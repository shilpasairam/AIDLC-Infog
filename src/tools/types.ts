import { Tool, CallToolResult } from '@modelcontextprotocol/sdk/types.js';

/**
 * Context passed to tool handlers
 */
export interface ToolContext {
  jiraClient: any;
  workflowInitializer: any;
}

/**
 * Tool handler function type
 */
export type ToolHandler = (args: any, context: ToolContext) => Promise<CallToolResult>;

/**
 * Tool definition with handler
 */
export interface ToolDefinition {
  tool: Tool;
  handler: ToolHandler;
}

