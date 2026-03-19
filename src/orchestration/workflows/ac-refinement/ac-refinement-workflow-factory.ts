import { WorkflowState } from '@/orchestration/workflows/domain/workflow-executor.js';
import { WORKFLOW_TYPES } from '@/orchestration/workflows/types/workflow-types.js';
import { WORKFLOW_STEP_STATUS } from '@/orchestration/workflows/types/workflow-step-definitions.js';
import { WorkflowFactoryContext } from '@/orchestration/workflows/types/workflow-factory-context.js';
import { createAIPrompt as createJiraGetTicketRecursiveAIPrompt } from '@/services/jira/tools/tool-jira--get-ticket-recursive.js';
import { createAIPrompt as createJiraPublishAcceptanceCriteriaAIPrompt } from '@/orchestration/workflows/tools/tool-jira--publish-acceptance-criteria.js';
import { EXTRACT_CODEBASE_CONTEXT_PROMPT } from './prompts/extract-codebase-context-prompt.js';
import { EXTRACT_DESIGN_CONTEXT_PROMPT } from './prompts/extract-design-context-prompt.js';
import { EXTRACT_ACCEPTANCE_CRITERIA_PROMPT } from './prompts/extract-acceptance-criteria-prompt.js';
import { NORMALIZE_ACCEPTANCE_CRITERIA_PROMPT } from './prompts/normalize-acceptance-criteria-prompt.js';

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
        id: 'extract_codebase_context',
        name: 'Extract Codebase Context',
        aiPrompt: EXTRACT_CODEBASE_CONTEXT_PROMPT,
        status: WORKFLOW_STEP_STATUS.PENDING,
        output_file: 'raw/codebase-context.json',
        depends_on: ['extract_jira_context'],
      },
      {
        id: 'extract_design_context',
        name: 'Extract Design Context from Screenshots',
        aiPrompt: EXTRACT_DESIGN_CONTEXT_PROMPT,
        status: WORKFLOW_STEP_STATUS.PENDING,
        output_file: 'raw/design-context.json',
        depends_on: ['extract_jira_context'],
      },
      {
        id: 'extract_acceptance_criteria',
        name: 'Build Acceptance Criteria',
        aiPrompt: EXTRACT_ACCEPTANCE_CRITERIA_PROMPT,
        status: WORKFLOW_STEP_STATUS.PENDING,
        output_file: 'analysis/acceptance-criteria.json',
        depends_on: ['extract_jira_context', 'extract_codebase_context', 'extract_design_context'],
      },
      {
        id: 'normalize_acceptance_criteria',
        name: 'Normalize Acceptance Criteria',
        aiPrompt: NORMALIZE_ACCEPTANCE_CRITERIA_PROMPT,
        status: WORKFLOW_STEP_STATUS.PENDING,
        output_file: 'generated/normalized-acceptance-criteria.json',
        depends_on: ['extract_acceptance_criteria'],
      },
      {
        id: 'publish_acceptance_criteria',
        name: 'Publish Acceptance Criteria to Jira',
        aiPrompt: createJiraPublishAcceptanceCriteriaAIPrompt(
          `Publish the normalized acceptance criteria to ${jiraId}.`,
          {
            jira_id: jiraId,
            ac_file_path: 'generated/normalized-acceptance-criteria.json'
          },
          'After publishing, save a summary of the publish operation to the output file.'
        ),
        status: WORKFLOW_STEP_STATUS.PENDING,
        output_file: 'generated/publish-result.json',
        depends_on: ['normalize_acceptance_criteria'],
      },
    ],
    metadata: {
      total_steps: 6,
      completed_steps: 0,
      pending_steps: 6,
      progress_percentage: 0,
    },
  };
}

