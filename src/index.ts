#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import dotenv from 'dotenv';
import { JiraClient } from './jira-client.js';
import { JiraConfig } from './types.js';

// Load environment variables
dotenv.config();

// Validate required environment variables
const requiredEnvVars = ['JIRA_BASE_URL', 'JIRA_EMAIL', 'JIRA_API_TOKEN'];
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`Error: ${envVar} is not set in environment variables`);
    process.exit(1);
  }
}

// Initialize Jira configuration
const jiraConfig: JiraConfig = {
  baseUrl: process.env.JIRA_BASE_URL!,
  email: process.env.JIRA_EMAIL!,
  apiToken: process.env.JIRA_API_TOKEN!,
  maxDepth: parseInt(process.env.MAX_RECURSION_DEPTH || '10', 10),
};

// Create Jira client
const jiraClient = new JiraClient(jiraConfig);

// Define available tools
const TOOLS: Tool[] = [
  {
    name: 'extract_jira_ticket',
    description: 
      'Extract complete information from a Jira ticket including all child tickets recursively. ' +
      'This tool fetches the ticket details, all subtasks, and their children up to a maximum depth. ' +
      'It also includes linked issues for context.',
    inputSchema: {
      type: 'object',
      properties: {
        ticket_key: {
          type: 'string',
          description: 'The Jira ticket key (e.g., PROJ-123)',
        },
        include_linked: {
          type: 'boolean',
          description: 'Whether to include linked issues in the output (default: true)',
          default: true,
        },
        format: {
          type: 'string',
          enum: ['text', 'json'],
          description: 'Output format: "text" for human-readable or "json" for structured data (default: text)',
          default: 'text',
        },
      },
      required: ['ticket_key'],
    },
  },
  {
    name: 'get_jira_ticket',
    description:
      'Fetch basic information about a single Jira ticket without recursively fetching children. ' +
      'Use this for quick lookups when you don\'t need the full hierarchy.',
    inputSchema: {
      type: 'object',
      properties: {
        ticket_key: {
          type: 'string',
          description: 'The Jira ticket key (e.g., PROJ-123)',
        },
      },
      required: ['ticket_key'],
    },
  },
];

// Create MCP server
const server = new Server(
  {
    name: 'jira-ticket-extractor',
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
    tools: TOOLS,
  };
});

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === 'extract_jira_ticket') {
      const ticketKey = args?.ticket_key as string;
      const format = (args?.format as string) || 'text';

      if (!ticketKey) {
        throw new Error('ticket_key is required');
      }

      // Reset processed tickets for new extraction
      jiraClient.resetProcessedTickets();

      // Extract ticket with children
      const extractedTicket = await jiraClient.extractTicketWithChildren(ticketKey);

      if (format === 'json') {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(extractedTicket, null, 2),
            },
          ],
        };
      } else {
        const formattedText = jiraClient.formatTicket(extractedTicket);
        return {
          content: [
            {
              type: 'text',
              text: formattedText,
            },
          ],
        };
      }
    } else if (name === 'get_jira_ticket') {
      const ticketKey = args?.ticket_key as string;

      if (!ticketKey) {
        throw new Error('ticket_key is required');
      }

      const ticket = await jiraClient.fetchTicket(ticketKey);

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(ticket, null, 2),
          },
        ],
      };
    } else {
      throw new Error(`Unknown tool: ${name}`);
    }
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

