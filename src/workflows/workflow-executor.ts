import * as fs from 'fs';
import * as path from 'path';
import { WorkflowInitializer, WorkflowType } from '@/workflows/workflow-init.js';

export interface WorkflowStep {
  name: string;
  description: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed' | 'skipped';
  output_file: string;
  depends_on?: string[];
  completed_at?: string;
  error?: string;
}

export interface WorkflowState {
  workflow_type: WorkflowType;
  workflow_id: string;
  jira_id: string;
  created_at: string;
  updated_at: string;
  config: Record<string, any>;
  steps: Record<string, WorkflowStep>;
  metadata: {
    total_steps: number;
    completed_steps: number;
    pending_steps: number;
    progress_percentage: number;
  };
}

export interface StepExecutionContext {
  stepId: string;
  stepInfo: WorkflowStep;
  outputPath: string;
  fullOutputPath: string;
  workflowDir: string;
}

/**
 * WorkflowExecutor enforces the correct execution pattern for workflow steps.
 * 
 * Usage:
 * ```typescript
 * const executor = new WorkflowExecutor(workspaceRoot, 'ac-refinement', 'BAMC-8902');
 * 
 * // Begin a step - automatically marks as in_progress and returns output path
 * const context = await executor.beginStep('1_extract_jira');
 * 
 * // Execute your logic
 * const data = await extractJiraData();
 * 
 * // Save output - automatically saves to correct path
 * await executor.saveStepOutput(context, data);
 * 
 * // Complete step - validates file exists and marks as completed
 * await executor.completeStep(context);
 * ```
 */
export class WorkflowExecutor {
  private workflowInitializer: WorkflowInitializer;
  private workspaceRoot: string;
  private workflowType: WorkflowType;
  private jiraId: string;
  private workflowDir: string;

  constructor(workspaceRoot: string, workflowType: WorkflowType, jiraId: string) {
    this.workflowInitializer = new WorkflowInitializer();
    this.workspaceRoot = workspaceRoot;
    this.workflowType = workflowType;
    this.jiraId = jiraId;
    this.workflowDir = path.join(
      workspaceRoot,
      '.fincrimes-mcp-workflows',
      workflowType,
      jiraId
    );
  }

  /**
   * Load the current workflow state
   */
  private loadState(): WorkflowState {
    const state = this.workflowInitializer.loadWorkflowState(
      this.workspaceRoot,
      this.workflowType,
      this.jiraId
    );

    if (!state) {
      throw new Error(
        `No workflow found for ${this.jiraId}. Initialize a workflow first using initialize_workflow.`
      );
    }

    return state;
  }

  /**
   * Get information about a specific step
   */
  getStepInfo(stepId: string): WorkflowStep {
    const state = this.loadState();
    const step = state.steps[stepId];

    if (!step) {
      throw new Error(`Step ${stepId} not found in workflow ${this.jiraId}`);
    }

    return step;
  }

  /**
   * Get the full output path for a step
   */
  getOutputPath(stepId: string): { relative: string; absolute: string } {
    const step = this.getStepInfo(stepId);
    const relativePath = step.output_file;
    const absolutePath = path.join(this.workflowDir, relativePath);

    return {
      relative: relativePath,
      absolute: absolutePath,
    };
  }

  /**
   * Begin executing a step
   * - Validates dependencies are met
   * - Marks step as in_progress
   * - Resets dependent steps to pending (for retries)
   * - Returns execution context with output path
   */
  async beginStep(stepId: string): Promise<StepExecutionContext> {
    const state = this.loadState();
    const step = state.steps[stepId];

    if (!step) {
      throw new Error(`Step ${stepId} not found in workflow ${this.jiraId}`);
    }

    // Check dependencies
    if (step.depends_on && step.depends_on.length > 0) {
      for (const depStepId of step.depends_on) {
        const depStep = state.steps[depStepId];
        if (!depStep || depStep.status !== 'completed') {
          throw new Error(
            `Cannot start step ${stepId}: dependency ${depStepId} is not completed (status: ${depStep?.status || 'not found'})`
          );
        }
      }
    }

    // If step is being restarted (was completed or failed), reset all dependent steps to pending
    if (step.status === 'completed' || step.status === 'failed') {
      this.resetDependentSteps(stepId, state);
    }

    // Mark step as in_progress
    this.workflowInitializer.updateWorkflowState(
      this.workspaceRoot,
      this.workflowType,
      this.jiraId,
      stepId,
      { status: 'in_progress' }
    );

    const paths = this.getOutputPath(stepId);

    return {
      stepId,
      stepInfo: step,
      outputPath: paths.relative,
      fullOutputPath: paths.absolute,
      workflowDir: this.workflowDir,
    };
  }

  /**
   * Reset all steps that depend on the given step to pending
   * This is used when restarting a step to ensure dependent steps are re-executed
   */
  private resetDependentSteps(stepId: string, state: WorkflowState): void {
    const dependentSteps: string[] = [];

    // Find all steps that depend on this step
    for (const [id, step] of Object.entries(state.steps)) {
      if (step.depends_on && step.depends_on.includes(stepId)) {
        dependentSteps.push(id);
      }
    }

    // Recursively reset dependent steps
    for (const depStepId of dependentSteps) {
      const depStep = state.steps[depStepId];

      // Only reset if not already pending
      if (depStep.status !== 'pending') {
        // Reset this step to pending
        this.workflowInitializer.updateWorkflowState(
          this.workspaceRoot,
          this.workflowType,
          this.jiraId,
          depStepId,
          { status: 'pending' }
        );

        // Recursively reset steps that depend on this one
        this.resetDependentSteps(depStepId, state);
      }
    }
  }

  /**
   * Save step output to the correct path
   * - Automatically uses the output_file from workflow state
   * - Creates parent directories if needed
   * - Validates data is not empty
   */
  async saveStepOutput(
    context: StepExecutionContext,
    data: any,
    options?: { format?: 'json' | 'text'; encoding?: BufferEncoding }
  ): Promise<void> {
    const { fullOutputPath } = context;
    const format = options?.format || 'json';
    const encoding = options?.encoding || 'utf-8';

    // Validate data
    if (data === null || data === undefined) {
      throw new Error(`Cannot save empty data for step ${context.stepId}`);
    }

    // Ensure parent directory exists
    const parentDir = path.dirname(fullOutputPath);
    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }

    // Format and save data
    let content: string;
    if (format === 'json') {
      content = JSON.stringify(data, null, 2);
    } else {
      content = typeof data === 'string' ? data : String(data);
    }

    fs.writeFileSync(fullOutputPath, content, encoding);

    // Verify file was written
    if (!fs.existsSync(fullOutputPath)) {
      throw new Error(
        `Failed to save output file: ${fullOutputPath}. File does not exist after write.`
      );
    }

    const stats = fs.statSync(fullOutputPath);
    if (stats.size === 0) {
      throw new Error(
        `Failed to save output file: ${fullOutputPath}. File is empty after write.`
      );
    }
  }

  /**
   * Complete a step
   * - Validates output file exists
   * - Marks step as completed
   * - Returns updated workflow state
   */
  async completeStep(context: StepExecutionContext): Promise<WorkflowState> {
    const { stepId, fullOutputPath } = context;

    // Validate output file exists
    if (!fs.existsSync(fullOutputPath)) {
      throw new Error(
        `Cannot complete step ${stepId}: output file does not exist at ${fullOutputPath}. ` +
        `Use saveStepOutput() to save the output first.`
      );
    }

    // Validate file is not empty
    const stats = fs.statSync(fullOutputPath);
    if (stats.size === 0) {
      throw new Error(
        `Cannot complete step ${stepId}: output file is empty at ${fullOutputPath}`
      );
    }

    // Mark step as completed
    this.workflowInitializer.updateWorkflowState(
      this.workspaceRoot,
      this.workflowType,
      this.jiraId,
      stepId,
      {
        status: 'completed',
        completed_at: new Date().toISOString(),
      }
    );

    return this.loadState();
  }

  /**
   * Fail a step with an error message
   */
  async failStep(context: StepExecutionContext, error: string): Promise<WorkflowState> {
    const { stepId } = context;

    this.workflowInitializer.updateWorkflowState(
      this.workspaceRoot,
      this.workflowType,
      this.jiraId,
      stepId,
      {
        status: 'failed',
        error,
      }
    );

    return this.loadState();
  }

  /**
   * Execute a complete step with automatic error handling
   * - Begins the step
   * - Executes the provided function
   * - Saves output
   * - Completes or fails the step
   *
   * @param stepId The step to execute
   * @param executor Function that returns the data to save
   * @param options Save options
   */
  async executeStep<T = any>(
    stepId: string,
    executor: (context: StepExecutionContext) => Promise<T>,
    options?: { format?: 'json' | 'text'; encoding?: BufferEncoding }
  ): Promise<{ success: boolean; state: WorkflowState; error?: string }> {
    let context: StepExecutionContext;

    try {
      // Begin step
      context = await this.beginStep(stepId);

      // Execute user function
      const data = await executor(context);

      // Save output
      await this.saveStepOutput(context, data, options);

      // Complete step
      const state = await this.completeStep(context);

      return { success: true, state };
    } catch (error: any) {
      const errorMessage = error.message || String(error);

      // If we have a context, mark step as failed
      if (context!) {
        const state = await this.failStep(context, errorMessage);
        return { success: false, state, error: errorMessage };
      }

      // Otherwise, just throw
      throw error;
    }
  }

  /**
   * Get the current workflow state
   */
  getState(): WorkflowState {
    return this.loadState();
  }

  /**
   * Get the next pending step that has all dependencies met
   */
  getNextStep(): { stepId: string; step: WorkflowStep } | null {
    const state = this.loadState();

    for (const [stepId, step] of Object.entries(state.steps)) {
      if (step.status !== 'pending') {
        continue;
      }

      // Check if all dependencies are met
      if (step.depends_on && step.depends_on.length > 0) {
        const allDepsMet = step.depends_on.every(
          (depId) => state.steps[depId]?.status === 'completed'
        );
        if (!allDepsMet) {
          continue;
        }
      }

      return { stepId, step };
    }

    return null;
  }
}

