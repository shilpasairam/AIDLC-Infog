import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { JIRA_TOOL_NAMES } from '@/tools/toolnames.js';
import { z } from 'zod';

/**
 * Zod schema for jira__get_ticket parameters
 */
const JiraGetTicketParamsSchema = z.object({
  jira_id: z.string().describe('The Jira ticket key (e.g., PROJ-123)'),
});

/**
 * Inferred TypeScript type from Zod schema
 */
type JiraGetTicketParams = z.infer<typeof JiraGetTicketParamsSchema>;

/**
 * Tool: jira__get_ticket
 */
export const tool: Tool = {
  name: JIRA_TOOL_NAMES.GET_TICKET,
  description:
    'Fetch basic information about a single Jira ticket without recursively fetching children. ' +
    'Use this for quick lookups when you don\'t need the full hierarchy.',
  inputSchema: z.toJSONSchema(JiraGetTicketParamsSchema) as any,
};

export const handler: ToolHandler = async (args, context) => {
  // Parse and validate with Zod
  const { jira_id } = JiraGetTicketParamsSchema.parse(args);

  const ticket = await context.jiraClient.fetchTicket(jira_id);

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

