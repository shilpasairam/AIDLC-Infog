import { ENV_VARS } from '../../config/constants.js';

/**
 * Helper function to get workspace root from environment variable
 * Reads from WORKSPACE_ROOT environment variable which must be set in MCP configuration
 */
export function getWorkspaceRoot(): string {
  const workspaceRoot = process.env[ENV_VARS.WORKSPACE_ROOT];

  if (!workspaceRoot) {
    throw new Error(
      `${ENV_VARS.WORKSPACE_ROOT} environment variable is not set. ` +
      'Please configure it in your MCP server settings.'
    );
  }

  return workspaceRoot;
}

