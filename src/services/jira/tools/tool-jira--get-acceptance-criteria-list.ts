import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { JIRA_TOOL_NAMES } from '@/tools/toolnames.js';
import { z } from 'zod';

/**
 * Zod schema for jira__get_acceptance_criteria_list parameters
 */
const JiraGetAcceptanceCriteriaListParamsSchema = z.object({
  jira_id: z.string().describe('The Jira ticket key (e.g., PROJ-123)'),
});

/**
 * Inferred TypeScript type from Zod schema
 */
type JiraGetAcceptanceCriteriaListParams = z.infer<typeof JiraGetAcceptanceCriteriaListParamsSchema>;

/**
 * Interface for acceptance criteria item
 */
interface AcceptanceCriteriaItem {
  index: number;
  criteria: string;
  verified: boolean;
}

/**
 * Parse ADF (Atlassian Document Format) to extract acceptance criteria
 */
function parseAcceptanceCriteriaFromADF(adf: any): AcceptanceCriteriaItem[] {
  if (!adf || typeof adf !== 'object') {
    return [];
  }

  const items: AcceptanceCriteriaItem[] = [];

  // Handle taskList format (checkbox format)
  if (adf.type === 'doc' && adf.content) {
    for (const node of adf.content) {
      if (node.type === 'taskList' && node.content) {
        for (const taskItem of node.content) {
          if (taskItem.type === 'taskItem') {
            const verified = taskItem.attrs?.state === 'DONE';
            const text = extractTextFromTaskItem(taskItem);
            
            // Try to extract index from text like "AC-1: criteria text"
            const match = text.match(/^AC-(\d+):\s*(.+)$/);
            if (match) {
              items.push({
                index: parseInt(match[1], 10),
                criteria: match[2].trim(),
                verified,
              });
            } else {
              // If no AC-X format, use sequential numbering
              items.push({
                index: items.length + 1,
                criteria: text.trim(),
                verified,
              });
            }
          }
        }
      }
      // Handle table format
      else if (node.type === 'table' && node.content) {
        const rows = node.content.filter((row: any) => row.type === 'tableRow');
        
        // Skip header row (first row)
        for (let i = 1; i < rows.length; i++) {
          const row = rows[i];
          if (row.content && row.content.length >= 3) {
            const indexCell = row.content[0];
            const criteriaCell = row.content[1];
            const verifiedCell = row.content[row.content.length - 1]; // Last column is verified
            
            const index = parseInt(extractTextFromCell(indexCell), 10) || i;
            const criteria = extractTextFromCell(criteriaCell);
            const verifiedText = extractTextFromCell(verifiedCell).toLowerCase();
            const verified = verifiedText === 'yes' || verifiedText === 'true' || verifiedText === '✓';
            
            if (criteria) {
              items.push({ index, criteria, verified });
            }
          }
        }
      }
      // Handle plain paragraph/list format
      else if (node.type === 'paragraph' || node.type === 'bulletList' || node.type === 'orderedList') {
        const text = extractTextFromNode(node);
        if (text.trim()) {
          items.push({
            index: items.length + 1,
            criteria: text.trim(),
            verified: false,
          });
        }
      }
    }
  }

  return items;
}

/**
 * Extract text from a task item node
 */
function extractTextFromTaskItem(taskItem: any): string {
  if (!taskItem.content) return '';
  
  let text = '';
  for (const node of taskItem.content) {
    if (node.type === 'text') {
      text += node.text || '';
    } else if (node.content) {
      text += extractTextFromNode(node);
    }
  }
  return text;
}

/**
 * Extract text from a table cell
 */
function extractTextFromCell(cell: any): string {
  if (!cell || !cell.content) return '';
  
  let text = '';
  for (const node of cell.content) {
    text += extractTextFromNode(node);
  }
  return text.trim();
}

/**
 * Extract text from any ADF node recursively
 */
function extractTextFromNode(node: any): string {
  if (!node) return '';
  
  if (typeof node === 'string') return node;
  
  let text = '';
  
  if (node.type === 'text' && node.text) {
    text += node.text;
  }
  
  if (node.content && Array.isArray(node.content)) {
    for (const child of node.content) {
      text += extractTextFromNode(child);
    }
  }
  
  // Add spacing for certain node types
  if (node.type === 'paragraph' || node.type === 'listItem') {
    text += ' ';
  }
  
  return text;
}

/**
 * Tool: jira__get_acceptance_criteria_list
 */
export const tool: Tool = {
  name: JIRA_TOOL_NAMES.GET_ACCEPTANCE_CRITERIA_LIST,
  description:
    'Get the list of Acceptance Criteria from a Jira ticket. ' +
    'Returns a structured list with index, criteria text, and verification status.',
  inputSchema: z.toJSONSchema(JiraGetAcceptanceCriteriaListParamsSchema) as any,
};

export const handler: ToolHandler = async (args, context) => {
  // Parse and validate with Zod
  const { jira_id } = JiraGetAcceptanceCriteriaListParamsSchema.parse(args);

  // Fetch the ticket
  const ticket = await context.jiraClient.fetchTicket(jira_id);

  // Extract acceptance criteria from customfield_10118
  const acceptanceCriteriaRaw = ticket.fields.customfield_10118;

  if (!acceptanceCriteriaRaw) {
    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            jira_id,
            message: 'No acceptance criteria found for this ticket',
            items: [],
          }, null, 2),
        },
      ],
    };
  }

  // Parse the ADF to extract structured acceptance criteria
  const items = parseAcceptanceCriteriaFromADF(acceptanceCriteriaRaw);

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify({
          jira_id,
          total_count: items.length,
          verified_count: items.filter(item => item.verified).length,
          unverified_count: items.filter(item => !item.verified).length,
          items,
        }, null, 2),
      },
    ],
  };
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

/**
 * Create an AI prompt for using the jira__get_acceptance_criteria_list tool
 * @param instruction - Custom instruction describing what to do with the tool
 * @param params - Tool parameters (jira_id)
 * @param notes - Optional additional notes or context
 * @returns Formatted AI prompt string
 */
export function createAIPrompt(
  instruction: string,
  params: JiraGetAcceptanceCriteriaListParams,
  notes?: string
): string {
  let prompt = `${instruction}

Tool: ${tool.name}
Parameters:
  - jira_id: ${params.jira_id}`;

  if (notes) {
    prompt += `\n\n${notes}`;
  }

  return prompt;
}

