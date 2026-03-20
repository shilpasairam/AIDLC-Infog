/**
 * Workflow type constants
 * 
 * This file defines all available workflow types in the system.
 * When adding a new workflow type:
 * 1. Add it to the WORKFLOW_TYPES constant
 * 2. Create a corresponding template file in src/workflows/templates/
 * 3. Update the WorkflowType union type in workflow-init.ts if needed
 */

/**
 * Available workflow types
 */
export const WORKFLOW_TYPES = {
  /**
   * Acceptance Criteria Refinement workflow
   * Analyzes and improves acceptance criteria for Jira issues
   */
  AC_REFINEMENT: 'ac-refinement',
  /**
   * Test Cases Generation workflow
   * 5-phase testing workflow: Requirements Extraction, Functional Analysis, Test Case Creation, Test Coverage Analysis, Publish Results
   */
  TEST_CASES_GENERATION: 'test-cases-generation',
} as const;

/**
 * Type guard to check if a string is a valid workflow type
 */
export function isValidWorkflowType(type: string): boolean {
  return Object.values(WORKFLOW_TYPES).includes(type as any);
}

/**
 * Get all available workflow types as an array
 */
export function getAvailableWorkflowTypes(): string[] {
  return Object.values(WORKFLOW_TYPES);
}

/**
 * Workflow type union derived from WORKFLOW_TYPES constant
 */
export type WorkflowType = typeof WORKFLOW_TYPES[keyof typeof WORKFLOW_TYPES];

