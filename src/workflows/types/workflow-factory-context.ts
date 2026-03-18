/**
 * Context passed to workflow factory functions
 * Contains the necessary information to generate a workflow state
 */
export interface WorkflowFactoryContext {
  jiraId: string;
  createdAt: string;
  updatedAt: string;
}

