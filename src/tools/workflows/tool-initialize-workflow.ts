import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '../types.js';
import { getWorkspaceRoot } from './working-directory-provider.js';

/**
 * Tool: initialize_workflow
 */
export const tool: Tool = {
  name: 'initialize_workflow',
  description:
    'Initialize a new Acceptance Criteria Refinement workflow for any Jira issue (Epic, Story, Task, Bug, etc.). ' +
    'Creates directory structure, workflow state file, and templates for analyzing and improving acceptance criteria.',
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

  const syncDir = await context.workflowInitializer.initializeWorkflow({
    jiraId,
    workspaceRoot,
    workflowType: 'ac-refinement',
  });

  return {
    content: [
      {
        type: 'text',
        text: `Acceptance Criteria Refinement Workflow initialized successfully!\n\n` +
              `Jira Issue: ${jiraId}\n` +
              `Location: ${syncDir}\n\n` +
              `This workflow will help you:\n` +
              `- Extract and analyze acceptance criteria\n` +
              `- Identify ambiguous or missing ACs\n` +
              `- Generate improvement suggestions\n` +
              `- Validate ACs against code implementation\n\n` +
              `Next steps:\n` +
              `1. Check the workflow state: ${syncDir}/workflow-state.json\n` +
              `2. Review the README: ${syncDir}/README.md\n` +
              `3. Run step 1: Extract Jira data`,
      },
    ],
  };
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

