import { WorkflowState } from '@/orchestration/workflows/domain/workflow-executor.js';
import { WorkflowType } from '@/orchestration/workflows/types/workflow-types.js';
import { WorkflowStep } from '@/orchestration/workflows/types/workflow-state.js';
import { WorkflowFactoryContext } from '@/orchestration/workflows/types/workflow-factory-context.js';

/**
 * Parameters for building a workflow state
 */
export interface BuildWorkflowStateParams {
  context: WorkflowFactoryContext;
  workflowType: WorkflowType;
  steps: WorkflowStep[];
  config?: Record<string, any>;
}

/**
 * Utility function to build a workflow state with calculated metadata
 *
 * This eliminates boilerplate code from workflow factories by:
 * - Extracting jiraId, createdAt, updatedAt from context
 * - Generating the workflow_id from jiraId and workflowType
 * - Calculating metadata (total_steps, pending_steps) from the steps array
 * - Providing sensible defaults for config
 *
 * @param params - Workflow state parameters
 * @returns Complete workflow state with calculated metadata
 */
export function buildWorkflowState(params: BuildWorkflowStateParams): WorkflowState {
  const { context, workflowType, steps, config } = params;
  const { jiraId, createdAt, updatedAt } = context;

  const workflowId = `${jiraId.toLowerCase()}-${workflowType}`;

  return {
    workflow_type: workflowType,
    workflow_id: workflowId,
    jira_id: jiraId,
    created_at: createdAt,
    updated_at: updatedAt,
    config: config || { jira_id: jiraId },
    steps,
    metadata: {
      total_steps: steps.length,
      completed_steps: 0,
      pending_steps: steps.length,
      progress_percentage: 0,
    },
  };
}

