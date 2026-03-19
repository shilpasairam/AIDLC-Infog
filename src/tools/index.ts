import { Tool, CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolContext } from '@/tools/types.js';

// Import Jira tool definitions
import { toolDefinition as getJiraTicketRecursive } from '@/services/jira/tools/tool-get-jira-ticket-recursive.js';
import { toolDefinition as getJiraTicket } from '@/services/jira/tools/tool-get-jira-ticket.js';

// Import orchestration tool definitions
import { toolDefinition as startWorkflowAcRefinement } from '@/orchestration/workflows/ac-refinement/tools/tool-start-workflow-ac-refinement.js';
import { toolDefinition as getWorkflowStatus } from '@/orchestration/workflows/tools/tool-get-workflow-status.js';
import { toolDefinition as beginWorkflowStep } from '@/orchestration/workflows/tools/tool-begin-workflow-step.js';
import { toolDefinition as completeWorkflowStep } from '@/orchestration/workflows/tools/tool-complete-workflow-step.js';
import { toolDefinition as failWorkflowStep } from '@/orchestration/workflows/tools/tool-fail-workflow-step.js';
import { toolDefinition as publishAcceptanceCriteria } from '@/orchestration/workflows/tools/tool-publish-acceptance-criteria.js';
import { toolDefinition as mergeAcceptanceCriteria } from '@/orchestration/workflows/tools/tool-merge-acceptance-criteria.js';
import { toolDefinition as readCheckboxVerification } from '@/orchestration/workflows/tools/tool-read-checkbox-verification.js';

/**
 * All available tool definitions
 */
const allToolDefinitions: ToolDefinition[] = [
  // Jira tools
  getJiraTicketRecursive,
  getJiraTicket,

  // Orchestration tools
  startWorkflowAcRefinement,
  getWorkflowStatus,
  beginWorkflowStep,
  completeWorkflowStep,
  failWorkflowStep,
  mergeAcceptanceCriteria,
  publishAcceptanceCriteria,
  readCheckboxVerification,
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

