import { Tool, CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolContext } from '@/tools/types.js';

// Import Jira tool definitions
import { toolDefinition as getJiraTicketRecursive } from '@/tools/jira/tool-get-jira-ticket-recursive.js';
import { toolDefinition as getJiraTicket } from '@/tools/jira/tool-get-jira-ticket.js';

// Import workflow tool definitions
import { toolDefinition as initializeWorkflow } from '@/tools/workflows/tool-initialize-workflow.js';
import { toolDefinition as getWorkflowStatus } from '@/tools/workflows/tool-get-workflow-status.js';
import { toolDefinition as beginWorkflowStep } from '@/tools/workflows/tool-begin-workflow-step.js';
import { toolDefinition as completeWorkflowStep } from '@/tools/workflows/tool-complete-workflow-step.js';
import { toolDefinition as failWorkflowStep } from '@/tools/workflows/tool-fail-workflow-step.js';
import { toolDefinition as publishAcceptanceCriteria } from '@/tools/workflows/tool-publish-acceptance-criteria.js';
import { toolDefinition as mergeAcceptanceCriteria } from '@/tools/workflows/tool-merge-acceptance-criteria.js';
import { toolDefinition as readCheckboxVerification } from '@/tools/workflows/tool-read-checkbox-verification.js';

/**
 * All available tool definitions
 */
const allToolDefinitions: ToolDefinition[] = [
  // Jira tools
  getJiraTicketRecursive,
  getJiraTicket,

  // Workflow tools
  initializeWorkflow,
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

