import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { JIRA_TOOL_NAMES } from '@/tools/toolnames.js';

/**
 * Tool: jira__read_checkbox_verification
 *
 * Reads the Jira Acceptance Criteria field (customfield_10118) and extracts which acceptance criteria
 * are verified based on checkbox states (taskItem with state="DONE")
 */
export const tool: Tool = {
  name: JIRA_TOOL_NAMES.READ_CHECKBOX_VERIFICATION,
  description:
    'Read checkbox verification status from Jira Acceptance Criteria field (customfield_10118). ' +
    'Parses the field taskList and returns which ACs are verified (checked).',
  inputSchema: {
    type: 'object',
    properties: {
      jira_id: {
        type: 'string',
        description: 'The Jira issue ID (e.g., BAMC-8902)',
      },
    },
    required: ['jira_id'],
  },
};

export const handler: ToolHandler = async (args, context) => {
  const jiraId = args?.jira_id as string;

  if (!jiraId) {
    throw new Error('jira_id is required');
  }

  try {
    // Fetch the Jira ticket
    const issue = await context.jiraClient.fetchTicket(jiraId);
    const acceptanceCriteriaField = issue.fields?.customfield_10118;

    if (!acceptanceCriteriaField || !acceptanceCriteriaField.content) {
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              jiraId,
              verifiedCriteria: [],
              message: 'No acceptance criteria field content found',
            }, null, 2),
          },
        ],
      };
    }

    // Parse the acceptance criteria field to find taskList items
    const verifiedCriteria = parseTaskListForVerification(acceptanceCriteriaField.content);

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify({
            jiraId,
            verifiedCriteria,
            totalVerified: verifiedCriteria.length,
          }, null, 2),
        },
      ],
    };
  } catch (error: any) {
    throw new Error(`Failed to read checkbox verification: ${error.message}`);
  }
};

/**
 * Parse ADF content to find taskList items and extract verified criteria
 */
function parseTaskListForVerification(content: any[]): Array<{
  index: number;
  text: string;
  verified: boolean;
  author?: string;
  createdDate?: string;
  updatedDate?: string;
}> {
  const criteria: Array<{
    index: number;
    text: string;
    verified: boolean;
    author?: string;
    createdDate?: string;
    updatedDate?: string;
  }> = [];

  for (const node of content) {
    if (node.type === 'taskList' && node.content) {
      for (const taskItem of node.content) {
        if (taskItem.type === 'taskItem') {
          const state = taskItem.attrs?.state || 'TODO';
          const text = extractTextFromTaskItem(taskItem);
          
          // Extract AC index from text (e.g., "AC-1: ..." or "1. ...")
          const indexMatch = text.match(/^(?:AC-)?(\d+)[:.\s]/);
          if (indexMatch) {
            const index = parseInt(indexMatch[1], 10);
            
            // Extract metadata from text (author, dates)
            const metadata = extractMetadataFromText(text);
            
            criteria.push({
              index,
              text: text.split('\n')[0], // First line is the criteria text
              verified: state === 'DONE',
              author: metadata.author,
              createdDate: metadata.createdDate,
              updatedDate: metadata.updatedDate,
            });
          }
        }
      }
    }
    
    // Recursively search nested content
    if (node.content && Array.isArray(node.content)) {
      criteria.push(...parseTaskListForVerification(node.content));
    }
  }

  return criteria;
}

/**
 * Extract text from a taskItem node
 */
function extractTextFromTaskItem(taskItem: any): string {
  if (!taskItem.content) return '';
  
  let text = '';
  for (const node of taskItem.content) {
    if (node.type === 'text') {
      text += node.text;
    } else if (node.type === 'hardBreak') {
      text += '\n';
    } else if (node.content) {
      text += extractTextFromTaskItem(node);
    }
  }
  
  return text.trim();
}

/**
 * Extract metadata (author, dates) from checkbox text
 * Expected format: "AC-1: Criteria text\n📎 Source: BAMC-8902 | 👤 Created by: John on 2025-12-01 | 📅 Updated: 2026-03-18"
 */
function extractMetadataFromText(text: string): {
  author?: string;
  createdDate?: string;
  updatedDate?: string;
} {
  const authorMatch = text.match(/👤 Created by: ([^|]+)/);
  const createdMatch = text.match(/on (\d{4}-\d{2}-\d{2})/);
  const updatedMatch = text.match(/📅 Updated: (\d{4}-\d{2}-\d{2})/);
  
  return {
    author: authorMatch ? authorMatch[1].trim() : undefined,
    createdDate: createdMatch ? createdMatch[1] : undefined,
    updatedDate: updatedMatch ? updatedMatch[1] : undefined,
  };
}

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

