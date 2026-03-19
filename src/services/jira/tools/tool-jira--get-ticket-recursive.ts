import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';

/**
 * Tool: jira__get_ticket_recursive
 */
export const tool: Tool = {
  name: 'jira__get_ticket_recursive',
  description:
    'Get complete information from a Jira ticket including all child tickets recursively. ' +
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
};

export const handler: ToolHandler = async (args, context) => {
  const ticketKey = args?.ticket_key as string;
  const format = (args?.format as string) || 'text';

  if (!ticketKey) {
    throw new Error('ticket_key is required');
  }

  // Reset processed tickets for new extraction
  context.jiraClient.resetProcessedTickets();

  // Extract ticket with children
  const extractedTicket = await context.jiraClient.extractTicketWithChildren(ticketKey);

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
    const formattedText = context.jiraClient.formatTicket(extractedTicket);
    return {
      content: [
        {
          type: 'text',
          text: formattedText,
        },
      ],
    };
  }
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

