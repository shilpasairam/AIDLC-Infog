import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '../types.js';
import { getWorkspaceRoot } from './working-directory-provider.js';

/**
 * Tool: update_workflow_step (DEPRECATED)
 */
export const tool: Tool = {
  name: 'update_workflow_step',
  description:
    'DEPRECATED: Use execute_workflow_step instead. This tool directly updates step status without proper validation.',
  inputSchema: {
    type: 'object',
    properties: {
      jira_id: {
        type: 'string',
        description: 'The Jira issue ID (e.g., BAMC-8902, BAMC-10999)',
      },
      step_id: {
        type: 'string',
        description: 'Step ID (e.g., 1_extract_jira, 2_analyze_codebase)',
      },
      status: {
        type: 'string',
        enum: ['pending', 'in_progress', 'completed', 'failed', 'skipped'],
        description: 'New status for the step',
      },
      error: {
        type: 'string',
        description: 'Error message if status is failed',
      },
    },
    required: ['jira_id', 'step_id', 'status'],
  },
};

export const handler: ToolHandler = async (args, context) => {
  const jiraId = args?.jira_id as string;
  const stepId = args?.step_id as string;
  const status = args?.status as string;
  const error = args?.error as string | undefined;
  const workspaceRoot = getWorkspaceRoot();

  if (!jiraId || !stepId || !status) {
    throw new Error('jira_id, step_id and status are required');
  }

  const updates: any = { status };
  if (status === 'completed') {
    updates.completed_at = new Date().toISOString();
  }
  if (error) {
    updates.error = error;
  }

  context.workflowInitializer.updateWorkflowState(workspaceRoot, 'ac-refinement', jiraId, stepId, updates);

  const state = context.workflowInitializer.loadWorkflowState(workspaceRoot, 'ac-refinement', jiraId);

  return {
    content: [
      {
        type: 'text',
        text: `⚠️  DEPRECATED: Use begin_workflow_step and complete_workflow_step instead.\n\n` +
              `Step updated successfully!\n\n` +
              `Step: ${stepId}\n` +
              `Status: ${status}\n` +
              `Progress: ${state.metadata.progress_percentage}% (${state.metadata.completed_steps}/${state.metadata.total_steps} steps)`,
      },
    ],
  };
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

