import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { JIRA_TOOL_NAMES } from '@/tools/toolnames.js';
import { z } from 'zod';

/**
 * Zod schema for jira__get_ticket_recursive parameters
 */
const JiraGetTicketRecursiveParamsSchema = z.object({
  jira_id: z.string().describe('The Jira ticket key (e.g., PROJ-123)'),
  format: z.enum(['text', 'json']).optional().default('text').describe('Output format: "text" for human-readable or "json" for structured data (default: text)'),
});

/**
 * Inferred TypeScript type from Zod schema
 */
export type JiraGetTicketRecursiveParams = z.infer<typeof JiraGetTicketRecursiveParamsSchema>;

/**
 * Tool: jira__get_ticket_recursive
 */
export const tool: Tool = {
  name: JIRA_TOOL_NAMES.GET_TICKET_RECURSIVE,
  description:
    'Get complete information from a Jira ticket including all child tickets recursively. ' +
    'This tool fetches the ticket details, all subtasks, their children up to a maximum depth, ' +
    'and all linked issues.',
  inputSchema: z.toJSONSchema(JiraGetTicketRecursiveParamsSchema) as any,
};

export const handler: ToolHandler = async (args, context) => {
  // Parse and validate with Zod
  const params = JiraGetTicketRecursiveParamsSchema.parse(args);
  const { jira_id, format } = params;

  // Reset processed tickets for new extraction
  context.jiraClient.resetProcessedTickets();

  // Extract ticket with children
  const extractedTicket = await context.jiraClient.extractTicketWithChildren(jira_id);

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

/**
 * Create an AI prompt for using the jira__get_ticket_recursive tool
 * @param instruction - Custom instruction describing what to do with the tool
 * @param params - Tool parameters (jira_id, format)
 * @param notes - Optional additional notes or context
 * @returns Formatted AI prompt string
 */
export function createAIPrompt(
  instruction: string,
  params: JiraGetTicketRecursiveParams,
  notes?: string
): string {
  let prompt = `${instruction}

Tool: ${tool.name}
Parameters:
  - jira_id: ${params.jira_id}
  - format: ${params.format}`;

  if (notes) {
    prompt += `\n\n${notes}`;
  }

  return prompt;
}

