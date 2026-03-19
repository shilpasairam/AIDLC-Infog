import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { createWorkflowExecutor } from '@/orchestration/workflows/domain/workflow-helper.js';
import { getWorkspaceRoot } from '@/orchestration/workflows/domain/working-directory-provider.js';
import { WORKFLOW_TOOL_NAMES } from '@/tools/toolnames.js';

/**
 * Tool: workflow_state__fail_step
 */
export const tool: Tool = {
  name: WORKFLOW_TOOL_NAMES.WORKFLOW_STATE_FAIL_STEP,
  description:
    'Mark a workflow step as failed with an error message. This stops the workflow and records the error. ' +
    'Use this when a step encounters an error that prevents it from completing successfully.',
  inputSchema: {
    type: 'object',
    properties: {
      jira_id: {
        type: 'string',
        description: 'The Jira issue ID (e.g., BAMC-8902, BAMC-10999)',
      },
      step_id: {
        type: 'string',
        description: 'Step ID',
      },
      error: {
        type: 'string',
        description: 'Error message describing what went wrong',
      },
    },
    required: ['jira_id', 'step_id', 'error'],
  },
};

export const handler: ToolHandler = async (args) => {
  const jiraId = args?.jira_id as string;
  const stepId = args?.step_id as string;
  const error = args?.error as string;
  const workspaceRoot = getWorkspaceRoot();

  if (!jiraId || !stepId || !error) {
    throw new Error('jira_id, step_id, and error are required');
  }

  const executor = createWorkflowExecutor(workspaceRoot, jiraId);
  const stepInfo = executor.getStepInfo(stepId);
  const paths = executor.getOutputPath(stepId);

  // Create a minimal context for failStep
  const stepContext = {
    stepId,
    stepInfo,
    outputPath: paths.relative,
    fullOutputPath: paths.absolute,
    workflowDir: executor['workflowDir'], // Access the workflow directory from executor
  };

  const state = await executor.failStep(stepContext, error);

  return {
    content: [
      {
        type: 'text',
        text: `❌ Step failed: ${stepId}\n\n` +
              `Step Name: ${stepInfo.name}\n` +
              `Error: ${error}\n\n` +
              `Progress: ${state.metadata.progress_percentage}% (${state.metadata.completed_steps}/${state.metadata.total_steps} steps)\n\n` +
              `⚠️  Workflow stopped. Fix the error and retry the step to continue.`,
      },
    ],
  };
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

