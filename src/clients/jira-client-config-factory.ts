import { JiraConfig } from './types.js';
import { ENV_VARS, DEFAULT_VALUES } from '@/config/env-variables.js';

/**
 * Creates a JiraConfig object from environment variables
 * @returns JiraConfig object populated from environment variables
 * @throws Error if required environment variables are not set
 */
export function createJiraConfigFromEnv(): JiraConfig {
  return {
    baseUrl: process.env[ENV_VARS.JIRA_BASE_URL]!,
    email: process.env[ENV_VARS.JIRA_EMAIL]!,
    apiToken: process.env[ENV_VARS.JIRA_API_TOKEN]!,
    maxDepth: parseInt(
      process.env[ENV_VARS.MAX_RECURSION_DEPTH] || String(DEFAULT_VALUES.MAX_RECURSION_DEPTH),
      10
    ),
  };
}

