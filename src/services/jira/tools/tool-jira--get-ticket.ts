import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';

/**
 * Tool: jira__get_ticket
 */
export const tool: Tool = {
  name: 'jira__get_ticket',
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
};

export const handler: ToolHandler = async (args, context) => {
  const ticketKey = args?.ticket_key as string;

  if (!ticketKey) {
    throw new Error('ticket_key is required');
  }

  const ticket = await context.jiraClient.fetchTicket(ticketKey);

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify(ticket, null, 2),
      },
    ],
  };
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

