#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import dotenv from 'dotenv';
import { JiraClient } from './clients/jira-client.js';
import { JiraConfig } from './clients/types.js';
import { WorkflowInitializer } from './workflows/workflow-init.js';
import { getAllTools, executeTool, ToolContext } from './tools/index.js';
import { ENV_VARS, REQUIRED_ENV_VARS, DEFAULT_VALUES } from './config/constants.js';

// Load environment variables
dotenv.config();

// Validate required environment variables
for (const envVar of REQUIRED_ENV_VARS) {
  if (!process.env[envVar]) {
    console.error(`Error: ${envVar} is not set in environment variables`);
    process.exit(1);
  }
}

// Initialize Jira configuration
const jiraConfig: JiraConfig = {
  baseUrl: process.env[ENV_VARS.JIRA_BASE_URL]!,
  email: process.env[ENV_VARS.JIRA_EMAIL]!,
  apiToken: process.env[ENV_VARS.JIRA_API_TOKEN]!,
  maxDepth: parseInt(
    process.env[ENV_VARS.MAX_RECURSION_DEPTH] || String(DEFAULT_VALUES.MAX_RECURSION_DEPTH),
    10
  ),
};

// Create Jira client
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

