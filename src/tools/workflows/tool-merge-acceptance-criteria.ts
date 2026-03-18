import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '../types.js';
import * as fs from 'fs';
import * as path from 'path';
import { JiraClient } from '../../clients/jira-client.js';

function getWorkspaceRoot(): string {
  const workspaceRoot = process.env.WORKSPACE_ROOT;
  if (!workspaceRoot) {
    throw new Error('WORKSPACE_ROOT environment variable is not set');
  }
  return workspaceRoot;
}

interface AcceptanceCriterion {
  criteria: string;
  source: string;
  createdDate?: string;
  updatedDate?: string;
  verified?: boolean;
}

interface MergedCriterion {
  index: number;
  criteria: string;
  source: string;
  createdDate: string;
  updatedDate: string;
  verified: boolean;
  status: 'existing' | 'new' | 'updated';
}

interface ExistingCriterion {
  index: number;
  criteria: string;
  source: string;
  createdDate: string;
  updatedDate: string;
  verified: boolean;
}

/**
 * Tool: merge_acceptance_criteria
 */
export const tool: Tool = {
  name: 'merge_acceptance_criteria',
  description:
    'Merge newly generated acceptance criteria with existing criteria from Jira, preserving manual edits and index numbers. ' +
    'This ensures that any work done manually in Jira is not overwritten.',
  inputSchema: {
    type: 'object',
    properties: {
      jira_id: {
        type: 'string',
        description: 'The Jira issue ID (e.g., BAMC-8902)',
      },
      new_ac_file_path: {
        type: 'string',
        description: 'Path to the newly generated acceptance criteria JSON file (relative to workspace root)',
      },
    },
    required: ['jira_id', 'new_ac_file_path'],
  },
};

export const handler: ToolHandler = async (args, context) => {
  const jiraId = args?.jira_id as string;
  const newAcFilePath = args?.new_ac_file_path as string;
  const workspaceRoot = getWorkspaceRoot();

  if (!jiraId || !newAcFilePath) {
    throw new Error('jira_id and new_ac_file_path are required');
  }

  try {
    // Read newly generated acceptance criteria
    const newAcPath = path.join(workspaceRoot, newAcFilePath);
    if (!fs.existsSync(newAcPath)) {
      throw new Error(`New acceptance criteria file not found: ${newAcPath}`);
    }

    const newAcData = JSON.parse(fs.readFileSync(newAcPath, 'utf-8'));
    const newCriteria: AcceptanceCriterion[] = newAcData.acceptanceCriteria || [];

    // Fetch existing acceptance criteria from Jira
    const existingCriteria = await fetchExistingCriteria(context.jiraClient, jiraId);

    // Merge criteria
    const mergedCriteria = mergeCriteria(existingCriteria, newCriteria);

    // Prepare output
    const output = {
      jiraId: jiraId,
      totalCriteria: mergedCriteria.length,
      existingCount: mergedCriteria.filter(c => c.status === 'existing').length,
      newCount: mergedCriteria.filter(c => c.status === 'new').length,
      updatedCount: mergedCriteria.filter(c => c.status === 'updated').length,
      mergedCriteria: mergedCriteria,
    };

    // Save merged criteria to output file
    const outputPath = path.join(workspaceRoot, '.fincrimes-mcp-workflows', 'ac-refinement', jiraId, 'analysis', 'merged-acceptance-criteria.json');
    const outputDir = path.dirname(outputPath);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }
    fs.writeFileSync(outputPath, JSON.stringify(output, null, 2), 'utf-8');

    return {
      content: [
        {
          type: 'text',
          text: `✅ Successfully merged acceptance criteria for ${jiraId}\n\n` +
                `Total Criteria: ${output.totalCriteria}\n` +
                `- Existing (unchanged): ${output.existingCount}\n` +
                `- New: ${output.newCount}\n` +
                `- Updated: ${output.updatedCount}\n\n` +
                `Merged criteria saved to: analysis/merged-acceptance-criteria.json\n` +
                `Index numbers preserved for existing criteria.`,
        },
      ],
      _meta: { output },
    };
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new Error(`Failed to merge acceptance criteria: ${errorMessage}`);
  }
};

async function fetchExistingCriteria(jiraClient: any, jiraId: string): Promise<ExistingCriterion[]> {
  try {
    const issue = await jiraClient.fetchTicket(jiraId);
    const acField = issue.fields?.customfield_10118;

    if (!acField || !acField.content) {
      return [];
    }

    // Parse ADF table to extract existing criteria
    return parseAdfTable(acField.content);
  } catch (error) {
    console.warn(`Could not fetch existing criteria from Jira: ${error}`);
    return [];
  }
}

function parseAdfTable(content: any[]): ExistingCriterion[] {
  const criteria: ExistingCriterion[] = [];

  for (const node of content) {
    if (node.type === 'table') {
      const rows = node.content || [];

      // Skip header row (first row)
      for (let i = 1; i < rows.length; i++) {
        const row = rows[i];
        if (row.type === 'tableRow') {
          const cells = row.content || [];

          // Support both 3-column (old) and 6-column (new) formats
          if (cells.length >= 3) {
            // Extract index, criteria, and source from table cells
            const indexCell = cells[0];
            const criteriaCell = cells[1];
            const sourceCell = cells[2];
            const createdDateCell = cells.length >= 6 ? cells[3] : null;
            const updatedDateCell = cells.length >= 6 ? cells[4] : null;
            const verifiedCell = cells.length >= 6 ? cells[5] : null;

            const index = extractTextFromCell(indexCell);
            const criteriaText = extractTextFromCell(criteriaCell);
            const sourceText = extractTextFromCell(sourceCell);
            const createdDate = createdDateCell ? extractTextFromCell(createdDateCell) : new Date().toISOString();
            const updatedDate = updatedDateCell ? extractTextFromCell(updatedDateCell) : new Date().toISOString();
            const verifiedText = verifiedCell ? extractTextFromCell(verifiedCell).toLowerCase() : 'no';

            if (index && criteriaText && sourceText) {
              criteria.push({
                index: parseInt(index, 10),
                criteria: criteriaText,
                source: sourceText,
                createdDate: createdDate,
                updatedDate: updatedDate,
                verified: verifiedText === 'yes' || verifiedText === 'true',
              });
            }
          }
        }
      }
    }
  }

  return criteria;
}

function extractTextFromCell(cell: any): string {
  if (!cell || !cell.content) return '';

  let text = '';
  for (const node of cell.content) {
    if (node.type === 'paragraph' && node.content) {
      for (const textNode of node.content) {
        if (textNode.type === 'text') {
          text += textNode.text;
        }
      }
      text += '\n';
    }
  }

  return text.trim();
}

function mergeCriteria(existing: ExistingCriterion[], newCriteria: AcceptanceCriterion[]): MergedCriterion[] {
  const merged: MergedCriterion[] = [];
  const usedIndices = new Set<number>();
  const now = new Date().toISOString();

  // First, add all existing criteria
  for (const existingCriterion of existing) {
    usedIndices.add(existingCriterion.index);

    // Check if this criterion has been updated in the new criteria
    const matchingNew = newCriteria.find(nc =>
      normalizeSource(nc.source) === normalizeSource(existingCriterion.source)
    );

    if (matchingNew && normalizeCriteria(matchingNew.criteria) !== normalizeCriteria(existingCriterion.criteria)) {
      // Criterion was updated - update the text and updatedDate
      merged.push({
        index: existingCriterion.index,
        criteria: matchingNew.criteria,
        source: matchingNew.source,
        createdDate: existingCriterion.createdDate,
        updatedDate: now,
        verified: existingCriterion.verified, // Preserve verification status
        status: 'updated',
      });
    } else {
      // Criterion unchanged - preserve all fields
      merged.push({
        index: existingCriterion.index,
        criteria: existingCriterion.criteria,
        source: existingCriterion.source,
        createdDate: existingCriterion.createdDate,
        updatedDate: existingCriterion.updatedDate,
        verified: existingCriterion.verified,
        status: 'existing',
      });
    }
  }

  // Now add new criteria that don't exist yet
  let nextIndex = Math.max(0, ...Array.from(usedIndices)) + 1;

  for (const newCriterion of newCriteria) {
    const alreadyExists = existing.some(ec =>
      normalizeSource(ec.source) === normalizeSource(newCriterion.source)
    );

    if (!alreadyExists) {
      merged.push({
        index: nextIndex++,
        criteria: newCriterion.criteria,
        source: newCriterion.source,
        createdDate: now,
        updatedDate: now,
        verified: false, // New criteria are not verified by default
        status: 'new',
      });
    }
  }

  // Sort by index
  merged.sort((a, b) => a.index - b.index);

  return merged;
}

function normalizeSource(source: string): string {
  // Extract Jira ID from URL or return as-is
  const match = source.match(/\/browse\/([A-Z]+-\d+)/);
  return match ? match[1] : source;
}

function normalizeCriteria(criteria: string): string {
  // Normalize whitespace and newlines for comparison
  return criteria.replace(/\s+/g, ' ').trim().toLowerCase();
}

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

