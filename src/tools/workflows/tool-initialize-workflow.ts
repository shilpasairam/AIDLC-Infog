import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { getWorkspaceRoot } from '@/tools/workflows/working-directory-provider.js';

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
              `This workflow consists of 4 steps:\n` +
              `1. Extract Jira Ticket Data - Pull complete ticket information from ${jiraId} and all children\n` +
              `2. Extract and Format Acceptance Criteria - Parse ACs and convert to Given-When-Then format\n` +
              `3. Merge with Existing Acceptance Criteria - Intelligently merge new ACs with existing ones (preserving manual edits, index numbers, dates, verification status)\n` +
              `4. Publish Acceptance Criteria to Jira - Update the Jira ticket's Acceptance Criteria field with merged results in table format\n\n` +
              `Next steps:\n` +
              `1. Check the workflow state: ${syncDir}/workflow-state.json\n` +
              `2. Review the README: ${syncDir}/README.md\n` +
              `3. Run step 1: Extract Jira Ticket Data`,
      },
    ],
  };
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

