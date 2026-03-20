import { WorkflowState } from '@/orchestration/workflows/types/workflow-state.js';
import { WorkflowType, WORKFLOW_TYPES } from '@/orchestration/workflows/types/workflow-types.js';
import { WorkflowFactoryContext } from '@/orchestration/workflows/types/workflow-factory-context.js';
import { createWorkflowState as createAcRefinementWorkflowState } from '@/orchestration/workflows/ac-refinement/ac-refinement-workflow-factory.js';
import { createWorkflowState as createTestCasesGenerationWorkflowState } from '@/orchestration/workflows/test-cases-generation/test-cases-generation-workflow-factory.js';

/**
 * Workflow factory function type
 * Factory functions generate workflow state objects
 */
export type WorkflowFactory = (context: WorkflowFactoryContext) => WorkflowState;

/**
 * Registry of workflow factories
 * Maps workflow type to its factory function
 */
const WORKFLOW_FACTORY_REGISTRY: Record<string, WorkflowFactory> = {
  [WORKFLOW_TYPES.AC_REFINEMENT]: createAcRefinementWorkflowState,
  [WORKFLOW_TYPES.TEST_CASES_GENERATION]: createTestCasesGenerationWorkflowState,
};

/**
 * Get the workflow factory for a specific workflow type
 * @param workflowType - The workflow type
 * @returns The workflow factory function
 * @throws Error if workflow type is not registered
 */
export function getWorkflowFactory(workflowType: WorkflowType): WorkflowFactory {
  const factory = WORKFLOW_FACTORY_REGISTRY[workflowType];

  if (!factory) {
    throw new Error(
      `No workflow factory found for workflow type: ${workflowType}. ` +
      `Available types: ${Object.keys(WORKFLOW_FACTORY_REGISTRY).join(', ')}`
    );
  }

  return factory;
}

/**
 * Generate a workflow state using the appropriate factory
 * @param workflowType - The workflow type
 * @param context - Factory context with jiraId and timestamps
 * @returns The generated workflow state
 */
export function generateWorkflowState(
  workflowType: WorkflowType,
  context: WorkflowFactoryContext
): WorkflowState {
  const factory = getWorkflowFactory(workflowType);
  return factory(context);
}

