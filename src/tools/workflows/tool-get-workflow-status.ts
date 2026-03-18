import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { getWorkspaceRoot } from '@/tools/workflows/working-directory-provider.js';

/**
 * Tool: get_workflow_status
 */
export const tool: Tool = {
  name: 'get_workflow_status',
  description:
    'Get the current status of a workflow including progress, completed steps, and pending steps.',
  inputSchema: {
    type: 'object',
    properties: {
      jira_id: {
        type: 'string',
        description: 'The Jira issue ID (e.g., BAMC-8902, BAMC-10999)',
      },
    },
    required: ['jira_id'],
  },
};

export const handler: ToolHandler = async (args, context) => {
  const jiraId = args?.jira_id as string;
  const workspaceRoot = getWorkspaceRoot();

  if (!jiraId) {
    throw new Error('jira_id is required');
  }

  const state = context.workflowInitializer.loadWorkflowState(workspaceRoot, 'ac-refinement', jiraId);

  if (!state) {
    throw new Error(`No workflow found for ${jiraId}. Initialize a workflow first using initialize_workflow.`);
  }

  const completedSteps = Object.entries(state.steps)
    .filter(([_, step]: [string, any]) => step.status === 'completed')
    .map(([id, step]: [string, any]) => `  ✅ ${id}: ${step.name}`);

  const inProgressSteps = Object.entries(state.steps)
    .filter(([_, step]: [string, any]) => step.status === 'in_progress')
    .map(([id, step]: [string, any]) => `  🔄 ${id}: ${step.name}`);

  const pendingSteps = Object.entries(state.steps)
    .filter(([_, step]: [string, any]) => step.status === 'pending')
    .map(([id, step]: [string, any]) => `  ⏳ ${id}: ${step.name}`);

  const failedSteps = Object.entries(state.steps)
    .filter(([_, step]: [string, any]) => step.status === 'failed')
    .map(([id, step]: [string, any]) => `  ❌ ${id}: ${step.name}${step.error ? ` (${step.error})` : ''}`);

  return {
    content: [
      {
        type: 'text',
        text: `Workflow Status: ${state.workflow_id}\n` +
              `Jira ID: ${state.jira_id || state.epic_key || 'N/A'}\n` +
              `Type: ${state.workflow_type}\n` +
              `Progress: ${state.metadata.progress_percentage}% (${state.metadata.completed_steps}/${state.metadata.total_steps} steps)\n\n` +
              (completedSteps.length > 0 ? `Completed Steps:\n${completedSteps.join('\n')}\n\n` : '') +
              (inProgressSteps.length > 0 ? `In Progress:\n${inProgressSteps.join('\n')}\n\n` : '') +
              (pendingSteps.length > 0 ? `Pending Steps:\n${pendingSteps.join('\n')}\n\n` : '') +
              (failedSteps.length > 0 ? `Failed Steps:\n${failedSteps.join('\n')}\n\n` : '') +
              `\nFull state: ${workspaceRoot}/.fincrimes-mcp-workflows/ac-refinement/${jiraId}/workflow-state.json`,
      },
    ],
  };
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

