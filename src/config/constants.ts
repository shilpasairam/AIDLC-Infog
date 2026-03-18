/**
 * Environment variable names used throughout the application
 */
export const ENV_VARS = {
  // Jira Configuration
  JIRA_BASE_URL: 'JIRA_BASE_URL',
  JIRA_EMAIL: 'JIRA_EMAIL',
  JIRA_API_TOKEN: 'JIRA_API_TOKEN',
  
  // Workspace Configuration
  WORKSPACE_ROOT: 'WORKSPACE_ROOT',
  
  // Optional Configuration
  MAX_RECURSION_DEPTH: 'MAX_RECURSION_DEPTH',
} as const;

/**
 * Required environment variables that must be set for the MCP server to run
 */
export const REQUIRED_ENV_VARS = [
  ENV_VARS.JIRA_BASE_URL,
  ENV_VARS.JIRA_EMAIL,
  ENV_VARS.JIRA_API_TOKEN,
  ENV_VARS.WORKSPACE_ROOT,
] as const;

/**
 * Default values for optional environment variables
 */
export const DEFAULT_VALUES = {
  MAX_RECURSION_DEPTH: 10,
} as const;

