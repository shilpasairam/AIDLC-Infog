import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { JIRA_TOOL_NAMES } from '@/tools/toolnames.js';
import * as fs from 'fs';
import * as path from 'path';
import {
  PublishInputSchema,
  validateWithContext
} from '@/orchestration/workflows/schemas.js';

function getWorkspaceRoot(): string {
  const workspaceRoot = process.env.WORKSPACE_ROOT;
  if (!workspaceRoot) {
    throw new Error('WORKSPACE_ROOT environment variable is not set');
  }
  return workspaceRoot;
}

/**
 * Tool: jira__publish_acceptance_criteria
 */
export const tool: Tool = {
  name: JIRA_TOOL_NAMES.PUBLISH_ACCEPTANCE_CRITERIA,
  description:
    'Publish formatted acceptance criteria to a Jira ticket\'s Acceptance Criteria field as checkboxes. ' +
    'Reads the acceptance criteria from the workflow output file and updates the Jira ticket with a checkbox list.',
  inputSchema: {
    type: 'object',
    properties: {
      jira_id: {
        type: 'string',
        description: 'The Jira issue ID (e.g., BAMC-8902)',
      },
      ac_file_path: {
        type: 'string',
        description: 'Path to the acceptance criteria JSON file (relative to workspace root)',
      },
    },
    required: ['jira_id', 'ac_file_path'],
  },
};

export const handler: ToolHandler = async (args, context) => {
  const jiraId = args?.jira_id as string;
  const acFilePath = args?.ac_file_path as string;
  const workspaceRoot = getWorkspaceRoot();
  const stepContext = `[${jiraId}] [Step 4: Publish]`;

  if (!jiraId || !acFilePath) {
    throw new Error(`${stepContext} jira_id and ac_file_path are required`);
  }

  // Validate JIRA_EMAIL is set
  if (!process.env.JIRA_EMAIL) {
    throw new Error(`${stepContext} JIRA_EMAIL environment variable is required`);
  }

  try {
    // Get the current user's Jira email (the person running the workflow)
    const currentUserEmail = process.env.JIRA_EMAIL;

    // Read the acceptance criteria file
    const fullPath = path.join(workspaceRoot, acFilePath);

    if (!fs.existsSync(fullPath)) {
      throw new Error(`${stepContext} Acceptance criteria file not found: ${fullPath}`);
    }

    let acData;
    try {
      const fileContent = fs.readFileSync(fullPath, 'utf-8');
      acData = JSON.parse(fileContent);
    } catch (error) {
      throw new Error(`${stepContext} Failed to parse JSON file: ${error instanceof Error ? error.message : String(error)}`);
    }

    // Validate input data against schema (this will throw if invalid)
    validateWithContext(
      acData,
      PublishInputSchema,
      stepContext
    );

    // Support both formats: { acceptanceCriteria: [...] } and { mergedCriteria: [...] }
    let acceptanceCriteria;
    if (acData.mergedCriteria && Array.isArray(acData.mergedCriteria)) {
      // Merged format - extract all fields including author, dates, verified status
      acceptanceCriteria = acData.mergedCriteria.map((mc: any, idx: number) => {
        if (!mc.criteria || !mc.source) {
          throw new Error(`${stepContext} Invalid AC at index ${idx}: missing criteria or source`);
        }
        return {
          criteria: mc.criteria,
          source: mc.source,
          index: mc.index,
          createdDate: mc.createdDate,
          updatedDate: mc.updatedDate,
          verified: mc.verified || false,
          // Use existing author if present (for verified/existing ACs), otherwise use current user
          author: mc.author || currentUserEmail,
        };
      });
    } else if (acData.acceptanceCriteria && Array.isArray(acData.acceptanceCriteria)) {
      // Standard format - these are newly generated ACs, so author is the current user
      acceptanceCriteria = acData.acceptanceCriteria.map((ac: any, idx: number) => {
        if (!ac.criteria || !ac.source) {
          throw new Error(`${stepContext} Invalid AC at index ${idx}: missing criteria or source`);
        }
        return {
          criteria: ac.criteria,
          source: ac.source,
          index: ac.index,
          createdDate: ac.createdDate,
          updatedDate: ac.updatedDate,
          verified: ac.verified || false,
          // For new ACs, author is always the current user running the workflow
          author: ac.author || currentUserEmail,
        };
      });
    } else {
      throw new Error(`${stepContext} Invalid acceptance criteria format. Expected { acceptanceCriteria: [...] } or { mergedCriteria: [...] }`);
    }

    // Update Jira ticket with acceptance criteria as checkboxes
    try {
      await context.jiraClient.updateAcceptanceCriteriaWithCheckboxes(jiraId, acceptanceCriteria);
    } catch (error) {
      throw new Error(`${stepContext} Failed to update Jira: ${error instanceof Error ? error.message : String(error)}`);
    }

    return {
      content: [
        {
          type: 'text',
          text: `✅ Successfully published ${acceptanceCriteria.length} acceptance criteria to ${jiraId} as checkboxes\n\n` +
                `Each checkbox includes:\n` +
                `- AC number and criteria text\n` +
                `- Source ticket\n` +
                `- Author and created date\n` +
                `- Updated date\n` +
                `- Verification status (checked/unchecked)\n\n` +
                `The acceptance criteria have been updated in the Acceptance Criteria field (customfield_10118).`,
        },
      ],
    };
  } catch (error: any) {
    // If error already has context, re-throw as-is
    if (error instanceof Error && error.message.includes(stepContext)) {
      throw error;
    }
    // Otherwise, add context
    throw new Error(`${stepContext} Failed to publish acceptance criteria: ${error.message}`);
  }
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

