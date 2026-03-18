import { Tool, CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolContext } from './types.js';

// Import Jira tool definitions
import { toolDefinition as extractJiraTicket } from './jira/tool-extract-jira-ticket.js';
import { toolDefinition as getJiraTicket } from './jira/tool-get-jira-ticket.js';

// Import workflow tool definitions
import { toolDefinition as initializeWorkflow } from './workflows/tool-initialize-workflow.js';
import { toolDefinition as getWorkflowStatus } from './workflows/tool-get-workflow-status.js';
import { toolDefinition as updateWorkflowStep } from './workflows/tool-update-workflow-step.js';
import { toolDefinition as beginWorkflowStep } from './workflows/tool-begin-workflow-step.js';
import { toolDefinition as completeWorkflowStep } from './workflows/tool-complete-workflow-step.js';
import { toolDefinition as failWorkflowStep } from './workflows/tool-fail-workflow-step.js';
import { toolDefinition as getStepOutputPath } from './workflows/tool-get-step-output-path.js';
import { toolDefinition as publishAcceptanceCriteria } from './workflows/tool-publish-acceptance-criteria.js';
import { toolDefinition as mergeAcceptanceCriteria } from './workflows/tool-merge-acceptance-criteria.js';

/**
 * All available tool definitions
 */
const allToolDefinitions: ToolDefinition[] = [
  // Jira tools
  extractJiraTicket,
  getJiraTicket,

  // Workflow tools
  initializeWorkflow,
  getWorkflowStatus,
  updateWorkflowStep,
  beginWorkflowStep,
  completeWorkflowStep,
  failWorkflowStep,
  getStepOutputPath,
  mergeAcceptanceCriteria,
  publishAcceptanceCriteria,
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
export type { ToolContext, ToolDefinition } from './types.js';

