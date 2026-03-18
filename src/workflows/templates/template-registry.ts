import { WorkflowState } from '@/workflows/workflow-executor.js';
import { WorkflowType } from '@/workflows/workflow-init.js';
import { WORKFLOW_TYPES } from '@/workflows/workflow-constants.js';
import { generateAcRefinementTemplate, TemplateContext } from './ac-refinement-template.js';

/**
 * Template generator function type
 */
export type TemplateGenerator = (context: TemplateContext) => WorkflowState;

/**
 * Registry of workflow template generators
 * Maps workflow type to its template generator function
 */
const TEMPLATE_REGISTRY: Record<string, TemplateGenerator> = {
  [WORKFLOW_TYPES.AC_REFINEMENT]: generateAcRefinementTemplate,
};

/**
 * Get the template generator for a specific workflow type
 * @param workflowType - The workflow type
 * @returns The template generator function
 * @throws Error if workflow type is not registered
 */
export function getTemplateGenerator(workflowType: WorkflowType): TemplateGenerator {
  const generator = TEMPLATE_REGISTRY[workflowType];
  
  if (!generator) {
    throw new Error(
      `No template generator found for workflow type: ${workflowType}. ` +
      `Available types: ${Object.keys(TEMPLATE_REGISTRY).join(', ')}`
    );
  }
  
  return generator;
}

/**
 * Generate a workflow state from a template
 * @param workflowType - The workflow type
 * @param context - Template context with jiraId and timestamps
 * @returns The generated workflow state
 */
export function generateWorkflowState(
  workflowType: WorkflowType,
  context: TemplateContext
): WorkflowState {
  const generator = getTemplateGenerator(workflowType);
  return generator(context);
}

