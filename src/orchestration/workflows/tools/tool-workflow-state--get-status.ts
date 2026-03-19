import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { getWorkspaceRoot } from '@/orchestration/workflows/domain/working-directory-provider.js';
import { discoverWorkflowType } from '@/orchestration/workflows/domain/workflow-helper.js';
import { WORKFLOW_STEP_STATUS } from '@/orchestration/workflows/types/workflow-step-definitions.js';
import { WORKFLOW_TOOL_NAMES } from '@/tools/toolnames.js';
import { formatDuration } from '@/utils/date-utils.js';
import * as path from 'path';

/**
 * Tool: workflow_state__get_status
 */
export const tool: Tool = {
  name: WORKFLOW_TOOL_NAMES.WORKFLOW_STATE_GET_STATUS,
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
    throw new Error(`No workflow found for ${jiraId}. Initialize a workflow first using the appropriate workflow initialization tool.`);
  }

  // Helper function to format step duration
  const formatStepDuration = (step: any): string => {
    if (!step.created_at || !step.completed_at) return '';
    return ` (${formatDuration(step.created_at, step.completed_at)})`;
  };

  const completedSteps = state.steps
    .filter((step: any) => step.status === WORKFLOW_STEP_STATUS.COMPLETED)
    .map((step: any) => `  ✅ Step ID: '${step.id}' - ${step.name}${formatStepDuration(step)}`);

  const inProgressSteps = state.steps
    .filter((step: any) => step.status === WORKFLOW_STEP_STATUS.IN_PROGRESS)
    .map((step: any) => `  🔄 Step ID: '${step.id}' - ${step.name}`);

  const pendingSteps = state.steps
    .filter((step: any) => step.status === WORKFLOW_STEP_STATUS.PENDING)
    .map((step: any) => `  ⏳ Step ID: '${step.id}' - ${step.name}`);

  const failedSteps = state.steps
    .filter((step: any) => step.status === WORKFLOW_STEP_STATUS.FAILED)
    .map((step: any) => `  ❌ Step ID: '${step.id}' - ${step.name}${step.error ? ` (${step.error})` : ''}`);

  // Get all available step IDs for reference
  const allStepIds: string[] = state.steps.map((step: any) => step.id);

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
              `\n📋 Available Step IDs (use these exact values with ${WORKFLOW_TOOL_NAMES.WORKFLOW_STATE_BEGIN_STEP}):\n` +
              allStepIds.map(id => `  - '${id}'`).join('\n') +
              `\n\nFull state: ${path.join(workspaceRoot, '.fincrimes-mcp-workflows', workflowType, jiraId, 'workflow-state.json')}`,
      },
    ],
  };
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

