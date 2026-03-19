import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { JIRA_TOOL_NAMES } from '@/tools/toolnames.js';
import * as fs from 'fs';
import * as path from 'path';
import { JiraClient } from '@/services/jira/jira-client.js';
import {
  ExtractedAcceptanceCriteriaSchema,
  MergedAcceptanceCriteriaSchema,
  validateWithContext,
  type AcceptanceCriterion,
  type MergedCriterion
} from '@/orchestration/workflows/schemas.js';
import { getCurrentTimestamp, createTimestampFromDate } from '@/utils/date-utils.js';
import { getWorkspaceRoot } from '@/orchestration/workflows/domain/working-directory-provider.js';
import { discoverWorkflowType } from '@/orchestration/workflows/domain/workflow-helper.js';

interface ExistingCriterion {
  index: number;
  criteria: string;
  source: string;
  createdDate: string;
  updatedDate: string;
  verified: boolean;
  author: string; // Jira user who created the AC
}

/**
 * Tool: jira__merge_acceptance_criteria
 */
export const tool: Tool = {
  name: JIRA_TOOL_NAMES.MERGE_ACCEPTANCE_CRITERIA,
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
  const stepContext = `[${jiraId}] [Step 3: Merge]`;

  if (!jiraId || !newAcFilePath) {
    throw new Error(`${stepContext} jira_id and new_ac_file_path are required`);
  }

  try {
    // Read newly generated acceptance criteria
    const newAcPath = path.join(workspaceRoot, newAcFilePath);
    if (!fs.existsSync(newAcPath)) {
      throw new Error(`${stepContext} New acceptance criteria file not found: ${newAcPath}`);
    }

    // Parse and validate the input JSON
    let newAcData;
    try {
      newAcData = JSON.parse(fs.readFileSync(newAcPath, 'utf-8'));
    } catch (error) {
      throw new Error(`${stepContext} Failed to parse JSON file: ${error instanceof Error ? error.message : String(error)}`);
    }

    // Validate the input data against schema
    const validatedData = validateWithContext(
      newAcData,
      ExtractedAcceptanceCriteriaSchema,
      stepContext
    );
    const newCriteria: AcceptanceCriterion[] = validatedData.acceptanceCriteria;

    // Fetch existing acceptance criteria from Jira (checkbox format)
    const existingCriteria = await fetchExistingCriteriaFromCheckboxes(context.jiraClient, jiraId, stepContext);

    // Merge criteria (verified/checked ACs are preserved completely)
    const mergedCriteria = mergeCriteria(existingCriteria, newCriteria);

    // Prepare output
    const verifiedCount = mergedCriteria.filter(c => c.verified).length;
    const output = {
      jiraId: jiraId,
      totalCriteria: mergedCriteria.length,
      verifiedCount: verifiedCount,
      existingCount: mergedCriteria.filter(c => c.status === 'existing').length,
      newCount: mergedCriteria.filter(c => c.status === 'new').length,
      updatedCount: mergedCriteria.filter(c => c.status === 'updated').length,
      mergedCriteria: mergedCriteria,
    };

    // Validate output against schema before saving
    const validatedOutput = validateWithContext(
      output,
      MergedAcceptanceCriteriaSchema,
      stepContext
    );

    // Save merged criteria to output file
    const workflowType = discoverWorkflowType(workspaceRoot, jiraId);
    const outputPath = path.join(workspaceRoot, '.fincrimes-mcp-workflows', workflowType, jiraId, 'analysis', 'merged-acceptance-criteria.json');
    const outputDir = path.dirname(outputPath);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    try {
      fs.writeFileSync(outputPath, JSON.stringify(validatedOutput, null, 2), 'utf-8');
    } catch (error) {
      throw new Error(`${stepContext} Failed to write output file: ${error instanceof Error ? error.message : String(error)}`);
    }

    return {
      content: [
        {
          type: 'text',
          text: `✅ Successfully merged acceptance criteria for ${jiraId}\n\n` +
                `Total Criteria: ${output.totalCriteria}\n` +
                `- Verified (locked): ${verifiedCount} ✅\n` +
                `- Existing (unchanged): ${output.existingCount}\n` +
                `- New: ${output.newCount}\n` +
                `- Updated: ${output.updatedCount}\n\n` +
                `⚠️ IMPORTANT: Verified (checked) criteria are NEVER updated - they are preserved exactly as-is.\n\n` +
                `Merged criteria saved to: analysis/merged-acceptance-criteria.json\n` +
                `Index numbers preserved for existing criteria.`,
        },
      ],
      _meta: { output },
    };
  } catch (error: unknown) {
    // If error already has context, re-throw as-is
    if (error instanceof Error && error.message.includes(stepContext)) {
      throw error;
    }
    // Otherwise, add context
    const errorMessage = error instanceof Error ? error.message : String(error);
    throw new Error(`${stepContext} Failed to merge acceptance criteria: ${errorMessage}`);
  }
};

/**
 * Fetch existing acceptance criteria from Jira checkboxes (customfield_10118)
 */
async function fetchExistingCriteriaFromCheckboxes(
  jiraClient: any,
  jiraId: string,
  context: string
): Promise<ExistingCriterion[]> {
  try {
    const issue = await jiraClient.fetchTicket(jiraId);
    const acField = issue.fields?.customfield_10118;

    if (!acField || !acField.content) {
      console.warn(`${context} No existing acceptance criteria found in Jira`);
      return [];
    }

    // Parse ADF taskList to extract existing criteria
    return parseTaskList(acField.content, context);
  } catch (error) {
    console.warn(`${context} Could not fetch existing criteria from Jira: ${error}`);
    return [];
  }
}

/**
 * Parse ADF taskList to extract acceptance criteria from checkboxes
 */
function parseTaskList(content: any[], context: string): ExistingCriterion[] {
  const criteria: ExistingCriterion[] = [];

  for (const node of content) {
    if (node.type === 'taskList' && node.content) {
      for (const taskItem of node.content) {
        if (taskItem.type === 'taskItem') {
          try {
            const state = taskItem.attrs?.state || 'TODO';
            const text = extractTextFromTaskItem(taskItem);

            // Extract AC index from text (e.g., "AC-1: ..." or "1. ...")
            const indexMatch = text.match(/^(?:AC-)?(\d+)[:.\s]/);
            if (!indexMatch) {
              console.warn(`${context} Could not extract AC index from text: ${text.substring(0, 50)}...`);
              continue;
            }

            const index = parseInt(indexMatch[1], 10);

            // Extract criteria text (first line, after "AC-X: ")
            const lines = text.split('\n');
            const criteriaLine = lines[0].replace(/^(?:AC-)?\d+[:.\s]*/, '').trim();

            if (!criteriaLine) {
              console.warn(`${context} Empty criteria text for AC-${index}`);
              continue;
            }

            // Extract metadata from second line
            const metadata = extractMetadataFromText(text);

            criteria.push({
              index,
              criteria: criteriaLine,
              source: metadata.source || 'Unknown',
              createdDate: metadata.createdDate || getCurrentTimestamp(),
              updatedDate: metadata.updatedDate || getCurrentTimestamp(),
              verified: state === 'DONE',
              author: metadata.author || 'Unknown',
            });
          } catch (error) {
            console.warn(`${context} Failed to parse taskItem: ${error instanceof Error ? error.message : String(error)}`);
            // Continue processing other items
          }
        }
      }
    }

    // Recursively search nested content
    if (node.content && Array.isArray(node.content)) {
      criteria.push(...parseTaskList(node.content, context));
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
 * Extract metadata (source, author, dates) from checkbox text
 * Expected format: "AC-1: Criteria text\\n📎 Source: BAMC-8902 | 👤 Created by: John on 2025-12-01 | 📅 Updated: 2026-03-18"
 */
function extractMetadataFromText(text: string): {
  source?: string;
  author?: string;
  createdDate?: string;
  updatedDate?: string;
} {
  const sourceMatch = text.match(/📎 Source: ([A-Z]+-\\d+)/);
  const authorMatch = text.match(/👤 Created by: ([^|]+?) on/);
  const createdMatch = text.match(/on (\\d{4}-\\d{2}-\\d{2})/);
  const updatedMatch = text.match(/📅 Updated: (\\d{4}-\\d{2}-\\d{2})/);

  return {
    source: sourceMatch ? `https://abrigo.atlassian.net/browse/${sourceMatch[1]}` : undefined,
    author: authorMatch ? authorMatch[1].trim() : undefined,
    createdDate: createdMatch ? createTimestampFromDate(createdMatch[1]) : undefined,
    updatedDate: updatedMatch ? createTimestampFromDate(updatedMatch[1]) : undefined,
  };
}

/**
 * Merge existing and new criteria
 * IMPORTANT: Verified (checked) criteria are NEVER updated - they are preserved exactly as-is
 */
function mergeCriteria(existing: ExistingCriterion[], newCriteria: AcceptanceCriterion[]): MergedCriterion[] {
  const merged: MergedCriterion[] = [];
  const usedIndices = new Set<number>();
  const now = getCurrentTimestamp();

  // First, add all existing criteria
  for (const existingCriterion of existing) {
    usedIndices.add(existingCriterion.index);

    // IMPORTANT: If the criterion is verified (checked), preserve it COMPLETELY - no updates allowed
    if (existingCriterion.verified) {
      merged.push({
        index: existingCriterion.index,
        criteria: existingCriterion.criteria,
        source: existingCriterion.source,
        createdDate: existingCriterion.createdDate,
        updatedDate: existingCriterion.updatedDate,
        verified: true,
        author: existingCriterion.author,
        status: 'existing',
      });
      continue; // Skip any update logic for verified criteria
    }

    // For unverified criteria, check if this criterion has been updated in the new criteria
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
        verified: false, // Unverified criteria remain unverified
        author: existingCriterion.author, // Preserve original author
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
        verified: false,
        author: existingCriterion.author,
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
        author: newCriterion.author || 'MCP Generated', // Use provided author or default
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

