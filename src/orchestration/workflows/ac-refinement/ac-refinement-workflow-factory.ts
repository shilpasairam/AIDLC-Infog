import { WorkflowState } from '@/orchestration/workflows/domain/workflow-executor.js';
import { WORKFLOW_TYPES } from '@/orchestration/workflows/types/workflow-types.js';
import { WORKFLOW_STEP_STATUS } from '@/orchestration/workflows/types/workflow-step-definitions.js';
import { WorkflowFactoryContext } from '@/orchestration/workflows/types/workflow-factory-context.js';
import { createAIPrompt as createJiraGetTicketRecursiveAIPrompt } from '@/services/jira/tools/tool-jira--get-ticket-recursive.js';

/**
 * Factory function to create an Acceptance Criteria Refinement workflow state
 */
export function createAcRefinementWorkflow(context: WorkflowFactoryContext): WorkflowState {
  const { jiraId, createdAt, updatedAt } = context;
  const workflowType = WORKFLOW_TYPES.AC_REFINEMENT;
  const workflowId = `${jiraId.toLowerCase()}-${workflowType}`;

  return {
    workflow_type: workflowType,
    workflow_id: workflowId,
    jira_id: jiraId,
    created_at: createdAt,
    updated_at: updatedAt,
    config: {
      jira_id: jiraId,
    },
    steps: [
      {
        id: 'extract_jira_context',
        name: 'Extract Data From Jira',
        aiPrompt: createJiraGetTicketRecursiveAIPrompt(
          `Extract complete information from ${jiraId} and all children recursively.`,
          { jira_id: jiraId, format: 'json' },
          'Save the output to the specified file path.'
        ),
        status: WORKFLOW_STEP_STATUS.PENDING,
        output_file: 'raw/jira-context.json',
      },
      {
        id: 'extract_acceptance_criteria',
        name: 'Build Acceptance Criteria',
        aiPrompt:
          'Parse and extract acceptance criteria from all tickets, then convert each to Given-When-Then format.\n\n' +
          'Format:\n' +
          'Given [initial context]\n' +
          'When [action occurs]\n' +
          'Then [expected outcome]\n\n' +
          'Example:\n' +
          'Given a user is logged in\n' +
          'When the user clicks the "Download Report" button\n' +
          'Then the report should be downloaded as a PDF\n\n' +
          'Output format: {"acceptanceCriteria": [{"criteria": "Given...\\nWhen...\\nThen...", "source": "Full Jira URL", "createdDate": "ISO date", "updatedDate": "ISO date", "verified": false, "author": "user@example.com"}]}\n\n' +
          "The 'criteria' field should contain ONLY the formatted Given-When-Then text.\n" +
          "The 'source' field should be the FULL Jira URL where the AC came from (e.g., 'https://abrigo.atlassian.net/browse/BAMC-8902').\n" +
          "The 'createdDate' and 'updatedDate' fields should be ISO 8601 formatted dates.\n" +
          "The 'verified' field should be false by default (will be set to true manually in Jira).\n" +
          "The 'author' field should be the email of the person running the workflow (from JIRA_EMAIL environment variable).",
        status: WORKFLOW_STEP_STATUS.PENDING,
        output_file: 'analysis/acceptance-criteria.json',
        depends_on: ['extract_jira_context'],
      },
      {
        id: 'merge_acceptance_criteria',
        name: 'Merge with Existing Acceptance Criteria',
        aiPrompt:
          'Fetch current acceptance criteria from Jira and intelligently merge with newly generated criteria.\n\n' +
          'Merge Strategy:\n' +
          '1. Fetch existing ACs from Jira (customfield_10118)\n' +
          '2. Parse existing table to extract current ACs with their index, dates, and verification status\n' +
          '3. Compare existing ACs with newly generated ACs\n' +
          '4. Preserve existing index numbers, created dates, and verification status for matching criteria\n' +
          "5. Update 'updatedDate' if criteria text changed\n" +
          '6. Add new criteria with next available index numbers and current timestamp\n' +
          '7. Preserve any manual edits or additions made in Jira\n\n' +
          'Output format: {"mergedCriteria": [{"index": 1, "criteria": "...", "source": "...", "createdDate": "...", "updatedDate": "...", "verified": false, "status": "existing|new|updated"}]}\n\n' +
          'This ensures that any work done manually in Jira is not overwritten.',
        status: WORKFLOW_STEP_STATUS.PENDING,
        output_file: 'analysis/merged-acceptance-criteria.json',
        depends_on: ['extract_acceptance_criteria'],
      },
      {
        id: 'publish_acceptance_criteria',
        name: 'Publish Acceptance Criteria to Jira',
        aiPrompt:
          "Publish the merged acceptance criteria back to the Jira ticket's Acceptance Criteria field in table format.\n\n" +
          'The table will have 6 columns:\n' +
          '- # (Index number)\n' +
          '- Acceptance Criteria (Given-When-Then formatted text)\n' +
          '- Source (Full Jira URL where the AC originated)\n' +
          '- Created Date (ISO 8601 formatted date)\n' +
          '- Updated Date (ISO 8601 formatted date)\n' +
          '- Verified (Checkbox - true/false)\n\n' +
          'This updates the customfield_10118 (Acceptance Criteria) field in Jira.',
        status: WORKFLOW_STEP_STATUS.PENDING,
        output_file: 'generated/publish-result.json',
        depends_on: ['merge_acceptance_criteria'],
      },
    ],
    metadata: {
      total_steps: 4,
      completed_steps: 0,
      pending_steps: 4,
      progress_percentage: 0,
    },
  };
}

