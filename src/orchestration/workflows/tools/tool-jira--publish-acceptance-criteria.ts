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

  try {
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
      // Merged format - extract only criteria, index, and verified status
      acceptanceCriteria = acData.mergedCriteria.map((mc: any, idx: number) => {
        if (!mc.criteria) {
          throw new Error(`${stepContext} Invalid AC at index ${idx}: missing criteria`);
        }
        return {
          criteria: mc.criteria,
          index: mc.index,
          verified: mc.verified || false,
        };
      });
    } else if (acData.acceptanceCriteria && Array.isArray(acData.acceptanceCriteria)) {
      // Standard format - extract only criteria, index, and verified status
      acceptanceCriteria = acData.acceptanceCriteria.map((ac: any, idx: number) => {
        if (!ac.criteria) {
          throw new Error(`${stepContext} Invalid AC at index ${idx}: missing criteria`);
        }
        return {
          criteria: ac.criteria,
          index: ac.index,
          verified: ac.verified || false,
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
                `- AC number and criteria text (Given-When-Then format)\n` +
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

/**
 * Parameters for the jira__publish_acceptance_criteria tool
 */
export interface JiraPublishAcceptanceCriteriaParams {
  jira_id: string;
  ac_file_path: string;
}

/**
 * Create an AI prompt for using the jira__publish_acceptance_criteria tool
 * @param instruction - Custom instruction describing what to do with the tool
 * @param params - Tool parameters (jira_id, ac_file_path)
 * @param notes - Optional additional notes or context
 * @returns Formatted AI prompt string
 */
export function createAIPrompt(
  instruction: string,
  params: JiraPublishAcceptanceCriteriaParams,
  notes?: string
): string {
  let prompt = `${instruction}

Tool: ${tool.name}
Parameters:
  - jira_id: ${params.jira_id}
  - ac_file_path: ${params.ac_file_path}

Expected Input Format (in the ac_file_path file):
{
  "acceptanceCriteria": [
    {
      "index": number,
      "criteria": "Given...When...Then",
      "verified": boolean (optional, defaults to false)
    }
  ]
}

The tool will:
1. Read the acceptanceCriteria array from the file
2. Create simple checkbox items in Jira's customfield_10118 (Acceptance Criteria field)
3. Each checkbox will display: AC-{index}: {criteria text}
4. Checkboxes will be checked if verified=true, unchecked otherwise`;

  if (notes) {
    prompt += `\n\n${notes}`;
  }

  return prompt;
}

