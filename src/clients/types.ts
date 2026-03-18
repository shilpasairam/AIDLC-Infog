/**
 * Jira ticket field types
 */
export interface JiraTicket {
  key: string;
  id: string;
  fields: {
    summary: string;
    description?: string;
    status: {
      name: string;
    };
    priority?: {
      name: string;
    };
    assignee?: {
      displayName: string;
      emailAddress: string;
    };
    reporter?: {
      displayName: string;
      emailAddress: string;
    };
    created: string;
    updated: string;
    issuetype: {
      name: string;
    };
    parent?: {
      key: string;
      fields: {
        summary: string;
      };
    };
    subtasks?: Array<{
      key: string;
      fields: {
        summary: string;
        status: {
          name: string;
        };
      };
    }>;
    issuelinks?: Array<{
      type: {
        name: string;
        inward: string;
        outward: string;
      };
      inwardIssue?: {
        key: string;
        fields: {
          summary: string;
          status: {
            name: string;
          };
        };
      };
      outwardIssue?: {
        key: string;
        fields: {
          summary: string;
          status: {
            name: string;
          };
        };
      };
    }>;
    [key: string]: any;
  };
}

/**
 * Extracted ticket information with hierarchy
 */
export interface ExtractedTicket {
  key: string;
  id: string;
  summary: string;
  description?: string;
  acceptanceCriteria?: string;
  status: string;
  priority?: string;
  assignee?: string;
  reporter?: string;
  created: string;
  updated: string;
  issueType: string;
  parent?: {
    key: string;
    summary: string;
  };
  children: ExtractedTicket[];
  linkedIssues: Array<{
    key: string;
    summary: string;
    status: string;
    linkType: string;
  }>;
  depth: number;
}

/**
 * Configuration for Jira client
 */
export interface JiraConfig {
  baseUrl: string;
  email: string;
  apiToken: string;
  maxDepth: number;
}

