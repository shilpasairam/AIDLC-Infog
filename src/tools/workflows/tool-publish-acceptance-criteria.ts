import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '../types.js';
import * as fs from 'fs';
import * as path from 'path';

function getWorkspaceRoot(): string {
  const workspaceRoot = process.env.WORKSPACE_ROOT;
  if (!workspaceRoot) {
    throw new Error('WORKSPACE_ROOT environment variable is not set');
  }
  return workspaceRoot;
}

/**
 * Tool: publish_acceptance_criteria
 */
export const tool: Tool = {
  name: 'publish_acceptance_criteria',
  description:
    'Publish formatted acceptance criteria to a Jira ticket\'s Acceptance Criteria field in table format. ' +
    'Reads the acceptance criteria from the workflow output file and updates the Jira ticket.',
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

  if (!jiraId || !acFilePath) {
    throw new Error('jira_id and ac_file_path are required');
  }

  try {
    // Read the acceptance criteria file
    const fullPath = path.join(workspaceRoot, acFilePath);
    
    if (!fs.existsSync(fullPath)) {
      throw new Error(`Acceptance criteria file not found: ${fullPath}`);
    }

    const fileContent = fs.readFileSync(fullPath, 'utf-8');
    const acData = JSON.parse(fileContent);

    // Support both formats: { acceptanceCriteria: [...] } and { mergedCriteria: [...] }
    let acceptanceCriteria;
    if (acData.mergedCriteria && Array.isArray(acData.mergedCriteria)) {
      // Merged format - extract criteria and source, preserving index
      acceptanceCriteria = acData.mergedCriteria.map((mc: any) => ({
        criteria: mc.criteria,
        source: mc.source,
        index: mc.index,
      }));
    } else if (acData.acceptanceCriteria && Array.isArray(acData.acceptanceCriteria)) {
      // Standard format
      acceptanceCriteria = acData.acceptanceCriteria;
    } else {
      throw new Error('Invalid acceptance criteria format. Expected { acceptanceCriteria: [...] } or { mergedCriteria: [...] }');
    }

    // Validate each AC has criteria and source
    for (const ac of acceptanceCriteria) {
      if (!ac.criteria || !ac.source) {
        throw new Error('Each acceptance criterion must have "criteria" and "source" fields');
      }
    }

    // Update Jira ticket with acceptance criteria
    await context.jiraClient.updateAcceptanceCriteria(jiraId, acceptanceCriteria);

    return {
      content: [
        {
          type: 'text',
          text: `✅ Successfully published ${acceptanceCriteria.length} acceptance criteria to ${jiraId} in table format\n\n` +
                `Table columns:\n` +
                `- # (Index)\n` +
                `- Acceptance Criteria (Given-When-Then format)\n` +
                `- Source (Jira ID)\n\n` +
                `The acceptance criteria have been updated in the Acceptance Criteria field.`,
        },
      ],
    };
  } catch (error: any) {
    throw new Error(`Failed to publish acceptance criteria: ${error.message}`);
  }
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

