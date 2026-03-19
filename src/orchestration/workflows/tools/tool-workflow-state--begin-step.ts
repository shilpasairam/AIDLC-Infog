import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { getWorkspaceRoot } from '@/orchestration/workflows/domain/working-directory-provider.js';
import { createWorkflowExecutor } from '@/orchestration/workflows/domain/workflow-helper.js';
import { tool as workflowStateFailStepTool } from '@/orchestration/workflows/tools/tool-workflow-state--fail-step.js';
import { tool as workflowStateCompleteStepTool } from '@/orchestration/workflows/tools/tool-workflow-state--complete-step.js';

/**
 * Tool: workflow_state__begin_step
 */
export const tool: Tool = {
  name: 'workflow_state__begin_step',
  description:
    'Begin executing a workflow step. This validates dependencies, marks the step as in_progress, ' +
    'and returns the correct output path where the step result should be saved. ' +
    `Use this before executing step logic, then use ${workflowStateCompleteStepTool.name} when done. ` +
    `If the step fails, use ${workflowStateFailStepTool.name} to mark it as failed and stop the workflow. ` +
    `IMPORTANT: Do NOT fall back to alternative tools if a step fails - always use ${workflowStateFailStepTool.name} to properly record the failure.`,
  inputSchema: {
    type: 'object',
    properties: {
      jira_id: {
        type: 'string',
        description: 'The Jira issue ID (e.g., BAMC-8902, BAMC-10999)',
      },
      step_id: {
        type: 'string',
        description: 'Step ID (e.g., extract_jira, extract_acceptance_criteria)',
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
  const stepContext = await executor.beginStep(stepId);

  return {
    content: [
      {
        type: 'text',
        text: `✅ Step started: ${stepId}\n\n` +
              `Step Name: ${stepContext.stepInfo.name}\n` +
              `AI Prompt: ${stepContext.stepInfo.aiPrompt}\n\n` +
              `📁 Output Path (relative): ${stepContext.outputPath}\n` +
              `📁 Output Path (absolute): ${stepContext.fullOutputPath}\n\n` +
              `Next Steps:\n` +
              `1. Execute your step logic\n` +
              `2. Save the output to: ${stepContext.fullOutputPath}\n` +
              `3. On success: Call ${workflowStateCompleteStepTool.name} with jira_id="${jiraId}" and step_id="${stepId}"\n` +
              `4. On failure: Call ${workflowStateFailStepTool.name} with jira_id="${jiraId}", step_id="${stepId}", and error message\n\n` +
              `⚠️  IMPORTANT: If any tool fails during this step, do NOT fall back to alternative tools. ` +
              `Use ${workflowStateFailStepTool.name} to properly record the failure and stop the workflow.`,
      },
    ],
  };
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

