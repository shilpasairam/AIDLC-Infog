import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { getWorkspaceRoot } from '@/orchestration/workflows/domain/working-directory-provider.js';
import { WORKFLOW_TYPES } from '@/orchestration/workflows/types/workflow-types.js';
import { createWorkflowState } from '@/orchestration/workflows/test-cases-generation/test-cases-generation-workflow-factory.js';
import { WORKFLOW_TOOL_NAMES } from '@/tools/toolnames.js';

/**
 * Tool: start_workflow_test_cases_generation
 *
 * Starts a Test Cases Generation workflow for a Jira issue.
 * This is a workflow-specific tool for test case generation workflows.
 */
export const tool: Tool = {
  name: WORKFLOW_TOOL_NAMES.START_WORKFLOW_TEST_CASES_GENERATION,
  description:
    'Start a Test Cases Generation workflow for a Jira issue. ' +
    'Creates directory structure, workflow state file, and executes a 4-phase test cases generation process: ' +
    '1) Extract Acceptance Criteria, 2) Create Test Cases, 3) Analyze Test Coverage, 4) Upload Results to Jira. ' +
    'This workflow helps create comprehensive test cases and coverage analysis from Jira acceptance criteria.',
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

  // Initialize the test cases generation workflow using the generic workflow infrastructure
  const syncDir = await context.workflowInitializer.initializeWorkflow({
    jiraId,
    workspaceRoot,
    workflowType: WORKFLOW_TYPES.TEST_CASES_GENERATION,
  });

  // Generate workflow state to extract step names dynamically
  const workflowState = createWorkflowState({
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
        text: `✅ Test Cases Generation workflow started successfully!\n\n` +
              `Jira Issue: ${jiraId}\n` +
              `Location: ${syncDir}\n\n` +
              `Next steps:\n` +
              `1. Check the workflow state: ${syncDir}/workflow-state.json\n` +
              `2. Use ${WORKFLOW_TOOL_NAMES.WORKFLOW_STATE_GET_STATUS} to see available steps\n` +
              `3. Use ${WORKFLOW_TOOL_NAMES.WORKFLOW_STATE_BEGIN_STEP} to start executing steps\n\n` +
              `This workflow will help you:\n` +
              stepList + '\n\n' +
              `📋 Available Step IDs (use these exact values with ${WORKFLOW_TOOL_NAMES.WORKFLOW_STATE_BEGIN_STEP}):\n` +
              stepIdsList,
      },
    ],
  };
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

