import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { getWorkspaceRoot } from '@/orchestration/workflows/domain/working-directory-provider.js';
import { WORKFLOW_TYPES } from '@/orchestration/workflows/types/workflow-types.js';
import { createAcRefinementWorkflow } from '@/orchestration/workflows/ac-refinement/ac-refinement-workflow-factory.js';
import { tool as workflowStateGetStatusTool } from '@/orchestration/workflows/tools/tool-workflow-state--get-status.js';
import { tool as workflowStateBeginStepTool } from '@/orchestration/workflows/tools/tool-workflow-state--begin-step.js';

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

  // Generate workflow state to extract step names dynamically
  const workflowState = createAcRefinementWorkflow({
    jiraId,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  // Build the step list dynamically from the workflow factory
  const stepList = workflowState.steps
    .map(step => `- ${step.name}`)
    .join('\n');

  // Build the available step IDs list
  const stepIdsList = workflowState.steps
    .map(step => `  - '${step.id}' (${step.name})`)
    .join('\n');

  return {
    content: [
      {
        type: 'text',
        text: `✅ Acceptance Criteria Refinement workflow started successfully!\n\n` +
              `Jira Issue: ${jiraId}\n` +
              `Location: ${syncDir}\n\n` +
              `Next steps:\n` +
              `1. Check the workflow state: ${syncDir}/workflow-state.json\n` +
              `2. Use ${workflowStateGetStatusTool.name} to see available steps\n` +
              `3. Use ${workflowStateBeginStepTool.name} to start executing steps\n\n` +
              `This workflow will help you:\n` +
              stepList + '\n\n' +
              `📋 Available Step IDs (use these exact values with ${workflowStateBeginStepTool.name}):\n` +
              stepIdsList,
      },
    ],
  };
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

