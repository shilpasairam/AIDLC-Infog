import { WorkflowState } from '@/orchestration/workflows/domain/workflow-executor.js';
import { WORKFLOW_TYPES } from '@/orchestration/workflows/types/workflow-types.js';
import { WORKFLOW_STEP_STATUS } from '@/orchestration/workflows/types/workflow-step-definitions.js';
import { WorkflowFactoryContext } from '@/orchestration/workflows/types/workflow-factory-context.js';
import { buildWorkflowState } from '@/orchestration/workflows/domain/workflow-state-builder.js';
import { createAIPrompt as createJiraGetAcceptanceCriteriaListAIPrompt } from '@/services/jira/tools/tool-jira--get-acceptance-criteria-list.js';
import { createAIPrompt as createJiraUploadFileAIPrompt } from '@/services/jira/tools/tool-jira--upload-file.js';
import { CREATE_TEST_CASES_PROMPT } from './prompts/create-test-cases-prompt.js';
import { ANALYZE_TEST_COVERAGE_PROMPT } from './prompts/analyze-test-coverage-prompt.js';

export function createWorkflowState(context: WorkflowFactoryContext): WorkflowState {
  const { jiraId } = context;

  return buildWorkflowState({
    context,
    workflowType: WORKFLOW_TYPES.TEST_CASES_GENERATION,
    steps: [
      {
        id: 'extract_acceptance_criteria',
        name: 'Extract Acceptance Criteria from Jira',
        aiPrompt: createJiraGetAcceptanceCriteriaListAIPrompt(
          `Extract the acceptance criteria list from ${jiraId} and save it to the output file.`,
          { jira_id: jiraId },
          'Save the acceptance criteria list as JSON to the specified output file.'
        ),
        status: WORKFLOW_STEP_STATUS.PENDING,
        output_file: 'raw/acceptance-criteria.json',
      },
      {
        id: 'create_test_cases',
        name: 'Create Test Cases',
        aiPrompt: CREATE_TEST_CASES_PROMPT,
        status: WORKFLOW_STEP_STATUS.PENDING,
        output_file: 'generated/test-cases.md',
        depends_on: ['extract_acceptance_criteria'],
      },
      {
        id: 'analyze_test_coverage',
        name: 'Analyze Test Coverage',
        aiPrompt: ANALYZE_TEST_COVERAGE_PROMPT,
        status: WORKFLOW_STEP_STATUS.PENDING,
        output_file: 'analysis/test-coverage.md',
        depends_on: ['create_test_cases'],
      },
      {
        id: 'upload_results',
        name: 'Upload Test Coverage to Jira',
        aiPrompt: createJiraUploadFileAIPrompt(
          `Upload the test coverage analysis file (analysis/test-coverage.md) to Jira ticket ${jiraId}.`,
          {
            jira_id: jiraId,
            file_path: '<WORKFLOW_DIR>/analysis/test-coverage.md',
          },
          'Replace <WORKFLOW_DIR> with the absolute workflow directory path before uploading. ' +
          'The workflow directory is: .fincrimes-mcp-workflows/test-cases-generation/' + jiraId
        ),
        status: WORKFLOW_STEP_STATUS.PENDING,
        output_file: 'generated/upload-result.md',
        depends_on: ['analyze_test_coverage'],
      },
    ],
  });
}

