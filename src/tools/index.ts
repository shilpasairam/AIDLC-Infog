import { Tool, CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolContext } from '@/tools/types.js';

// Import Jira tool definitions
import { toolDefinition as jiraGetTicketRecursive } from '@/services/jira/tools/tool-jira--get-ticket-recursive.js';
import { toolDefinition as jiraGetTicket } from '@/services/jira/tools/tool-jira--get-ticket.js';
import { toolDefinition as jiraPublishAcceptanceCriteria } from '@/orchestration/workflows/tools/tool-jira--publish-acceptance-criteria.js';
import { toolDefinition as jiraGetAcceptanceCriteriaList } from '@/services/jira/tools/tool-jira--get-acceptance-criteria-list.js';
import { toolDefinition as jiraUploadFile } from '@/services/jira/tools/tool-jira--upload-file.js';

// Import orchestration tool definitions
import { toolDefinition as startWorkflowAcRefinement } from '@/orchestration/workflows/ac-refinement/tools/tool-start-workflow-ac-refinement.js';
import { toolDefinition as startWorkflowTestCasesGeneration } from '@/orchestration/workflows/test-cases-generation/tools/tool-start-workflow-test-cases-generation.js';
import { toolDefinition as workflowStateGetStatus } from '@/orchestration/workflows/tools/tool-workflow-state--get-status.js';
import { toolDefinition as workflowStateBeginStep } from '@/orchestration/workflows/tools/tool-workflow-state--begin-step.js';
import { toolDefinition as workflowStateCompleteStep } from '@/orchestration/workflows/tools/tool-workflow-state--complete-step.js';
import { toolDefinition as workflowStateFailStep } from '@/orchestration/workflows/tools/tool-workflow-state--fail-step.js';

/**
 * All available tool definitions
 */
const allToolDefinitions: ToolDefinition[] = [
  // Jira tools
  jiraGetTicketRecursive,
  jiraGetTicket,
  jiraPublishAcceptanceCriteria,
  jiraGetAcceptanceCriteriaList,
  jiraUploadFile,

  // Orchestration tools
  startWorkflowAcRefinement,
  startWorkflowTestCasesGeneration,
  workflowStateGetStatus,
  workflowStateBeginStep,
  workflowStateCompleteStep,
  workflowStateFailStep,
];

/**
 * Get all tool schemas for listing
 */
export function getAllTools(): Tool[] {
  return allToolDefinitions.map(def => def.tool);
}

/**
 * Execute a tool by name
 */
export async function executeTool(
  name: string,
  args: any,
  context: ToolContext
): Promise<CallToolResult> {
  const toolDef = allToolDefinitions.find(def => def.tool.name === name);

  if (!toolDef) {
    throw new Error(`Unknown tool: ${name}`);
  }

  return await toolDef.handler(args, context);
}

/**
 * Export types for external use
 */
export type { ToolContext, ToolDefinition } from '@/tools/types.js';

