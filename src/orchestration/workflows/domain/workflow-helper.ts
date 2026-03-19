import * as fs from 'fs';
import * as path from 'path';
import { WorkflowExecutor } from '@/orchestration/workflows/domain/workflow-executor.js';
import { WorkflowType } from '@/orchestration/workflows/types/workflow-types.js';

/**
 * Discovers the workflow type for a given Jira ID by searching the workspace
 * @param workspaceRoot - The workspace root directory
 * @param jiraId - The Jira issue ID
 * @returns The workflow type if found
 * @throws Error if no workflow is found for the Jira ID
 */
export function discoverWorkflowType(workspaceRoot: string, jiraId: string): WorkflowType {
  const workflowsDir = path.join(workspaceRoot, '.fincrimes-mcp-workflows');
  
  if (!fs.existsSync(workflowsDir)) {
    throw new Error(
      `No workflows directory found at ${workflowsDir}. ` +
      `Initialize a workflow first using the appropriate workflow initialization tool.`
    );
  }

  // Check all workflow type directories
  const workflowTypes = fs.readdirSync(workflowsDir, { withFileTypes: true })
    .filter(dirent => dirent.isDirectory())
    .map(dirent => dirent.name);

  for (const workflowType of workflowTypes) {
    const workflowStatePath = path.join(
      workflowsDir,
      workflowType,
      jiraId,
      'workflow-state.json'
    );

    if (fs.existsSync(workflowStatePath)) {
      return workflowType as WorkflowType;
    }
  }

  throw new Error(
    `No workflow found for Jira ID ${jiraId}. ` +
    `Initialize a workflow first using the appropriate workflow initialization tool.`
  );
}

/**
 * Creates a WorkflowExecutor instance by automatically discovering the workflow type
 * @param workspaceRoot - The workspace root directory
 * @param jiraId - The Jira issue ID
 * @returns A WorkflowExecutor instance
 */
export function createWorkflowExecutor(
  workspaceRoot: string,
  jiraId: string
): WorkflowExecutor {
  const workflowType = discoverWorkflowType(workspaceRoot, jiraId);
  return new WorkflowExecutor(workspaceRoot, workflowType, jiraId);
}

