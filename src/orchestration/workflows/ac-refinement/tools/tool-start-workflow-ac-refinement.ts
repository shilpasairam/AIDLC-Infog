import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { getWorkspaceRoot } from '@/orchestration/workflows/domain/working-directory-provider.js';
import { WORKFLOW_TYPES } from '@/orchestration/workflows/types/workflow-types.js';

/**
 * Tool: start_workflow_ac_refinement
 * 
 * Starts an Acceptance Criteria Refinement workflow for a Jira issue.
 * This is a workflow-specific tool for AC refinement workflows.
 */
export const tool: Tool = {
  name: 'start_workflow_ac_refinement',
  description:
    'Start an Acceptance Criteria Refinement workflow for a Jira issue. ' +
    'Creates directory structure, workflow state file, and templates for analyzing and improving acceptance criteria. ' +
    'This workflow helps extract, refine, and publish acceptance criteria from Jira tickets.',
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

  // Initialize the AC refinement workflow using the generic workflow infrastructure
  const syncDir = await context.workflowInitializer.initializeWorkflow({
    jiraId,
    workspaceRoot,
    workflowType: WORKFLOW_TYPES.AC_REFINEMENT,
  });

  return {
    content: [
      {
        type: 'text',
        text: `✅ Acceptance Criteria Refinement workflow started successfully!\n\n` +
              `Jira Issue: ${jiraId}\n` +
              `Location: ${syncDir}\n\n` +
              `Next steps:\n` +
              `1. Check the workflow state: ${syncDir}/workflow-state.json\n` +
              `2. Review the README: ${syncDir}/README.md\n` +
              `3. Use workflow_state__get_status to see available steps\n` +
              `4. Use workflow_state__begin_step to start executing steps\n\n` +
              `This workflow will help you:\n` +
              `- Extract Jira ticket information\n` +
              `- Analyze and refine acceptance criteria\n` +
              `- Publish improved criteria back to Jira`,
      },
    ],
  };
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

