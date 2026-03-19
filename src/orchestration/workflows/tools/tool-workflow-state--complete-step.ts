import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { getWorkspaceRoot } from '@/orchestration/workflows/domain/working-directory-provider.js';
import { createWorkflowExecutor } from '@/orchestration/workflows/domain/workflow-helper.js';

/**
 * Tool: workflow_state__complete_step
 */
export const tool: Tool = {
  name: 'workflow_state__complete_step',
  description:
    'Complete a workflow step. This validates that the output file exists at the correct path, ' +
    'marks the step as completed, and updates workflow progress. ' +
    'Must be called after workflow_state__begin_step and after saving the step output.',
  inputSchema: {
    type: 'object',
    properties: {
      jira_id: {
        type: 'string',
        description: 'The Jira issue ID (e.g., BAMC-8902, BAMC-10999)',
      },
      step_id: {
        type: 'string',
        description: 'Step ID (e.g., 1_extract_jira, 2_extract_acceptance_criteria)',
      },
    },
    required: ['jira_id', 'step_id'],
  },
};

export const handler: ToolHandler = async (args) => {
  const jiraId = args?.jira_id as string;
  const stepId = args?.step_id as string;
  const workspaceRoot = getWorkspaceRoot();

  if (!jiraId || !stepId) {
    throw new Error('jira_id and step_id are required');
  }

  const executor = createWorkflowExecutor(workspaceRoot, jiraId);
  const paths = executor.getOutputPath(stepId);

  // Create a minimal context for completeStep
  const stepContext = {
    stepId,
    stepInfo: executor.getStepInfo(stepId),
    outputPath: paths.relative,
    fullOutputPath: paths.absolute,
    workflowDir: executor['workflowDir'], // Access the workflow directory from executor
  };

  const state = await executor.completeStep(stepContext);

  return {
    content: [
      {
        type: 'text',
        text: `✅ Step completed: ${stepId}\n\n` +
              `Progress: ${state.metadata.progress_percentage}% (${state.metadata.completed_steps}/${state.metadata.total_steps} steps)\n\n` +
              `Output saved to: ${paths.relative}`,
      },
    ],
  };
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

