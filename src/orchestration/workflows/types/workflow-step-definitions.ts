/**
 * Workflow Step Type Definitions
 *
 * This file defines all available workflow step types across all workflows.
 * Each workflow type has its own set of step types.
 */

/**
 * Workflow Step Status Constants
 */
export const WORKFLOW_STEP_STATUS = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  FAILED: 'failed',
  SKIPPED: 'skipped',
} as const;

/**
 * Workflow Step Status Type
 */
export type WorkflowStepStatus = typeof WORKFLOW_STEP_STATUS[keyof typeof WORKFLOW_STEP_STATUS];

/**
 * Workflow step definition
 * Each workflow template creates steps using this interface
 */
export interface WorkflowStepDefinition {
  id: string;
  name: string;
  /**
   * AI prompt that instructs the AI agent on how to execute this step.
   * Should include detailed instructions, expected output format, and examples.
   */
  aiPrompt: string;
  status: WorkflowStepStatus;
  output_file: string;
  depends_on?: string[];
  created_at?: string;
  updated_at?: string;
  completed_at?: string;
  error?: string;
}



