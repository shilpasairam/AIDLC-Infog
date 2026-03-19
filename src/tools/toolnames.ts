/**
 * Centralized Tool Names
 * 
 * This file contains all MCP tool names used throughout the application.
 * Import tool names from here to avoid circular dependencies and ensure consistency.
 */

/**
 * Jira-related tool names
 */
export const JIRA_TOOL_NAMES = {
  GET_TICKET: 'jira__get_ticket',
  GET_TICKET_RECURSIVE: 'jira__get_ticket_recursive',
  MERGE_ACCEPTANCE_CRITERIA: 'jira__merge_acceptance_criteria',
  PUBLISH_ACCEPTANCE_CRITERIA: 'jira__publish_acceptance_criteria',
  READ_CHECKBOX_VERIFICATION: 'jira__read_checkbox_verification',
} as const;

/**
 * Workflow orchestration tool names
 */
export const WORKFLOW_TOOL_NAMES = {
  START_WORKFLOW_AC_REFINEMENT: 'start_workflow_ac_refinement',
  WORKFLOW_STATE_GET_STATUS: 'workflow_state__get_status',
  WORKFLOW_STATE_BEGIN_STEP: 'workflow_state__begin_step',
  WORKFLOW_STATE_COMPLETE_STEP: 'workflow_state__complete_step',
  WORKFLOW_STATE_FAIL_STEP: 'workflow_state__fail_step',
} as const;

/**
 * All tool names combined
 */
export const TOOL_NAMES = {
  ...JIRA_TOOL_NAMES,
  ...WORKFLOW_TOOL_NAMES,
} as const;

/**
 * Type for all tool names
 */
export type ToolName = typeof TOOL_NAMES[keyof typeof TOOL_NAMES];

