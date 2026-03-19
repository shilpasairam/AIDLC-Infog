import * as fs from 'fs';
import * as path from 'path';
import { WorkflowInitializer } from '@/orchestration/workflows/domain/workflow-initializer.js';
import { WorkflowType } from '@/orchestration/workflows/types/workflow-types.js';
import { WORKFLOW_STEP_STATUS } from '@/orchestration/workflows/types/workflow-step-definitions.js';
import { WorkflowState, WorkflowStep, StepExecutionContext } from '@/orchestration/workflows/types/workflow-state.js';

// Re-export types for backward compatibility
export type { WorkflowState, WorkflowStep, StepExecutionContext };

/**
 * WorkflowExecutor enforces the correct execution pattern for workflow steps.
 * 
 * Usage:
 * ```typescript
 * const executor = new WorkflowExecutor(workspaceRoot, workflowType, jiraId);
 *
 * // Begin a step - automatically marks as in_progress and returns output path
 * // Use the exact step ID from the workflow definition
 * const context = await executor.beginStep(stepId);
 *
 * // Execute your logic
 * const data = await performStepLogic();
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
        `No workflow found for ${this.jiraId}. Initialize a workflow first using the appropriate workflow initialization tool.`
      );
    }

    return state;
  }

  /**
   * Get information about a specific step
   */
  getStepInfo(stepId: string): WorkflowStep {
    const state = this.loadState();
    const step = state.steps.find(s => s.id === stepId);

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
    const step = state.steps.find(s => s.id === stepId);

    if (!step) {
      const availableSteps = state.steps.map(s => s.id).join(', ');
      throw new Error(
        `Step '${stepId}' not found in workflow ${this.jiraId}.\n` +
        `Available step IDs: ${availableSteps}`
      );
    }

    // Check dependencies
    if (step.depends_on && step.depends_on.length > 0) {
      for (const depStepId of step.depends_on) {
        const depStep = state.steps.find(s => s.id === depStepId);
        if (!depStep || depStep.status !== WORKFLOW_STEP_STATUS.COMPLETED) {
          throw new Error(
            `Cannot start step ${stepId}: dependency ${depStepId} is not completed (status: ${depStep?.status || 'not found'})`
          );
        }
      }
    }

    // If step is being restarted (was completed or failed), reset all dependent steps to pending
    if (step.status === WORKFLOW_STEP_STATUS.COMPLETED || step.status === WORKFLOW_STEP_STATUS.FAILED) {
      this.resetDependentSteps(stepId, state);
    }

    const now = new Date().toISOString();

    // Mark step as in_progress
    // Set created_at if this is the first time the step is started
    const updates: any = {
      status: WORKFLOW_STEP_STATUS.IN_PROGRESS,
      updated_at: now,
    };

    // Only set created_at if it doesn't exist yet
    if (!step.created_at) {
      updates.created_at = now;
    }

    this.workflowInitializer.updateWorkflowState(
      this.workspaceRoot,
      this.workflowType,
      this.jiraId,
      stepId,
      updates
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
    // Find all steps that depend on this step
    const dependentSteps = state.steps.filter(
      step => step.depends_on && step.depends_on.includes(stepId)
    );

    // Recursively reset dependent steps
    for (const depStep of dependentSteps) {
      // Only reset if not already pending
      if (depStep.status !== WORKFLOW_STEP_STATUS.PENDING) {
        // Reset this step to pending
        this.workflowInitializer.updateWorkflowState(
          this.workspaceRoot,
          this.workflowType,
          this.jiraId,
          depStep.id,
          { status: WORKFLOW_STEP_STATUS.PENDING }
        );

        // Recursively reset steps that depend on this one
        this.resetDependentSteps(depStep.id, state);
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
    const now = new Date().toISOString();
    this.workflowInitializer.updateWorkflowState(
      this.workspaceRoot,
      this.workflowType,
      this.jiraId,
      stepId,
      {
        status: WORKFLOW_STEP_STATUS.COMPLETED,
        completed_at: now,
        updated_at: now,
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
        status: WORKFLOW_STEP_STATUS.FAILED,
        error,
        updated_at: new Date().toISOString(),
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

    for (const step of state.steps) {
      if (step.status !== WORKFLOW_STEP_STATUS.PENDING) {
        continue;
      }

      // Check if all dependencies are met
      if (step.depends_on && step.depends_on.length > 0) {
        const allDepsMet = step.depends_on.every(
          (depId) => state.steps.find(s => s.id === depId)?.status === WORKFLOW_STEP_STATUS.COMPLETED
        );
        if (!allDepsMet) {
          continue;
        }
      }

      return { stepId: step.id, step };
    }

    return null;
  }
}

