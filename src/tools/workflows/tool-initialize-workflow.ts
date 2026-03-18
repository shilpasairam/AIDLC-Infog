import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { getWorkspaceRoot } from '@/tools/workflows/working-directory-provider.js';
import { getAvailableWorkflowTypes } from '@/workflows/types/workflow-types.js';

/**
 * Tool: initialize_workflow
 */
export const tool: Tool = {
  name: 'initialize_workflow',
  description:
    'Initialize a new workflow for any Jira issue (Epic, Story, Task, Bug, etc.). ' +
    'Creates directory structure, workflow state file, and templates. ' +
    `Available workflow types: ${getAvailableWorkflowTypes().join(', ')}`,
  inputSchema: {
    type: 'object',
    properties: {
      jira_id: {
        type: 'string',
        description: 'The Jira issue ID (e.g., BAMC-8902, BAMC-10999)',
      },
      workflow_type: {
        type: 'string',
        description: `Workflow type to initialize. Available: ${getAvailableWorkflowTypes().join(', ')}`,
        enum: getAvailableWorkflowTypes(),
      },
    },
    required: ['jira_id', 'workflow_type'],
  },
};

export const handler: ToolHandler = async (args, context) => {
  const jiraId = args?.jira_id as string;
  const workflowType = args?.workflow_type as string;
  const workspaceRoot = getWorkspaceRoot();

  if (!jiraId || !workflowType) {
    throw new Error('jira_id and workflow_type are required');
  }

  const syncDir = await context.workflowInitializer.initializeWorkflow({
    jiraId,
    workspaceRoot,
    workflowType: workflowType as any,
  });

  return {
    content: [
      {
        type: 'text',
        text: `✅ Workflow initialized successfully!\n\n` +
              `Workflow Type: ${workflowType}\n` +
              `Jira Issue: ${jiraId}\n` +
              `Location: ${syncDir}\n\n` +
              `Next steps:\n` +
              `1. Check the workflow state: ${syncDir}/workflow-state.json\n` +
              `2. Review the README: ${syncDir}/README.md\n` +
              `3. Use get_workflow_status to see available steps\n` +
              `4. Use begin_workflow_step to start executing steps`,
      },
    ],
  };
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

