import { WorkflowType } from '@/orchestration/workflows/types/workflow-types.js';
import { WorkflowStepDefinition } from '@/orchestration/workflows/types/workflow-step-definitions.js';

/**
 * Workflow step type alias
 */
export type WorkflowStep = WorkflowStepDefinition;

/**
 * Workflow state interface
 * Represents the complete state of a workflow instance
 */
export interface WorkflowState {
  workflow_type: WorkflowType;
  workflow_id: string;
  jira_id: string;
  created_at: string;
  updated_at: string;
  config: Record<string, any>;
  steps: WorkflowStep[];
  metadata: {
    total_steps: number;
    completed_steps: number;
    pending_steps: number;
    progress_percentage: number;
  };
}

/**
 * Step execution context
 * Contains all information needed to execute a workflow step
 */
export interface StepExecutionContext {
  stepId: string;
  stepInfo: WorkflowStep;
  outputPath: string;
  fullOutputPath: string;
  workflowDir: string;
}

