import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { getWorkspaceRoot } from '@/tools/workflows/working-directory-provider.js';
import { discoverWorkflowType } from '@/tools/workflows/workflow-helper.js';
import { WORKFLOW_STEP_STATUS } from '@/workflows/types/workflow-step-definitions.js';
import * as path from 'path';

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

  const workflowType = discoverWorkflowType(workspaceRoot, jiraId);
  const state = context.workflowInitializer.loadWorkflowState(workspaceRoot, workflowType, jiraId);

  if (!state) {
    throw new Error(`No workflow found for ${jiraId}. Initialize a workflow first using initialize_workflow.`);
  }

  const completedSteps = Object.entries(state.steps)
    .filter(([_, step]: [string, any]) => step.status === WORKFLOW_STEP_STATUS.COMPLETED)
    .map(([id, step]: [string, any]) => `  ✅ ${id}: ${step.name}`);

  const inProgressSteps = Object.entries(state.steps)
    .filter(([_, step]: [string, any]) => step.status === WORKFLOW_STEP_STATUS.IN_PROGRESS)
    .map(([id, step]: [string, any]) => `  🔄 ${id}: ${step.name}`);

  const pendingSteps = Object.entries(state.steps)
    .filter(([_, step]: [string, any]) => step.status === WORKFLOW_STEP_STATUS.PENDING)
    .map(([id, step]: [string, any]) => `  ⏳ ${id}: ${step.name}`);

  const failedSteps = Object.entries(state.steps)
    .filter(([_, step]: [string, any]) => step.status === WORKFLOW_STEP_STATUS.FAILED)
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
              `\nFull state: ${path.join(workspaceRoot, '.fincrimes-mcp-workflows', workflowType, jiraId, 'workflow-state.json')}`,
      },
    ],
  };
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

