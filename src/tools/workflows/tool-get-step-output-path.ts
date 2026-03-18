import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '../types.js';
import { getWorkspaceRoot } from './working-directory-provider.js';
import { WorkflowExecutor } from '../../workflows/workflow-executor.js';

/**
 * Tool: get_step_output_path
 */
export const tool: Tool = {
  name: 'get_step_output_path',
  description:
    'Get the correct output path for a workflow step without starting it. ' +
    'Use this to check where a step\'s output should be saved.',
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

  const executor = new WorkflowExecutor(workspaceRoot, 'ac-refinement', jiraId);
  const paths = executor.getOutputPath(stepId);
  const stepInfo = executor.getStepInfo(stepId);

  return {
    content: [
      {
        type: 'text',
        text: `Step: ${stepId}\n` +
              `Name: ${stepInfo.name}\n` +
              `Status: ${stepInfo.status}\n\n` +
              `📁 Relative Path: ${paths.relative}\n` +
              `📁 Absolute Path: ${paths.absolute}\n\n` +
              `Dependencies: ${stepInfo.depends_on?.join(', ') || 'None'}`,
      },
    ],
  };
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

