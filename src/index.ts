#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import dotenv from 'dotenv';
import { JiraClient } from '@/services/jira/jira-client.js';
import { createJiraConfigFromEnv } from '@/services/jira/jira-client-config-factory.js';
import { WorkflowInitializer } from '@/orchestration/workflows/domain/workflow-initializer.js';
import { getAllTools, executeTool, ToolContext } from '@/tools/index.js';
import { REQUIRED_ENV_VARS } from '@/config/env-variables.js';

// Load environment variables
dotenv.config();

// Validate required environment variables
for (const envVar of REQUIRED_ENV_VARS) {
  if (!process.env[envVar]) {
    console.error(`Error: ${envVar} is not set in environment variables`);
    process.exit(1);
  }
}

// Initialize Jira configuration and create client
const jiraConfig = createJiraConfigFromEnv();
const jiraClient = new JiraClient(jiraConfig);

// Create workflow initializer
const workflowInitializer = new WorkflowInitializer();

// Create tool context
const toolContext: ToolContext = {
  jiraClient,
  workflowInitializer,
};

// Create MCP server
const server = new Server(
  {
    name: 'fincrimes-mcp-workflows',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Handle tool listing
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: getAllTools(),
  };
});

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    return await executeTool(name, args, toolContext);
  } catch (error: any) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Jira Ticket Extractor MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

