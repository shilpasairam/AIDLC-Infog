import axios, { AxiosInstance } from 'axios';
import FormData from 'form-data';
import * as fs from 'fs';
import * as path from 'path';
import { JiraConfig, JiraTicket, ExtractedTicket } from '@/services/jira/types.js';

/**
 * Maximum depth for recursive Jira ticket extraction
 * Prevents infinite loops and excessive API calls
 */
const MAX_RECURSION_DEPTH = 10;

export class JiraClient {
  private client: AxiosInstance;
  private processedTickets: Set<string> = new Set();

  constructor(config: JiraConfig) {

    const auth = Buffer.from(`${config.email}:${config.apiToken}`).toString('base64');

    this.client = axios.create({
      baseURL: `${config.baseUrl}/rest/api/3`,
      headers: {
        'Authorization': `Basic ${auth}`,
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Extract plain text from Atlassian Document Format (ADF)
   */
  private extractTextFromADF(adf: any): string {
    if (!adf || typeof adf !== 'object') {
      return String(adf || '');
    }

    // If it's already a string, return it
    if (typeof adf === 'string') {
      return adf;
    }

    let text = '';

    // Handle ADF content array
    if (adf.content && Array.isArray(adf.content)) {
      for (const node of adf.content) {
        text += this.extractTextFromADF(node);
      }
    }

    // Handle text nodes
    if (adf.type === 'text' && adf.text) {
      text += adf.text;
    }

    // Add line breaks for certain node types
    if (adf.type === 'paragraph' || adf.type === 'heading') {
      text += '\n';
    }

    if (adf.type === 'hardBreak') {
      text += '\n';
    }

    // Add bullet points for list items
    if (adf.type === 'listItem') {
      text = '• ' + text;
    }

    return text;
  }

  /**
   * Fetch a single ticket from Jira
   */
  async fetchTicket(ticketKey: string): Promise<JiraTicket> {
    try {
      const response = await this.client.get(`/issue/${ticketKey}`, {
        params: {
          expand: 'names,schema',
          fields: '*all',
        },
      });
      return response.data;
    } catch (error: any) {
      // Provide detailed error information
      const statusCode = error.response?.status;
      const statusText = error.response?.statusText;
      const errorData = error.response?.data;

      let errorMessage = `Failed to fetch ticket ${ticketKey}: ${error.message}`;
      if (statusCode) {
        errorMessage += ` (HTTP ${statusCode}${statusText ? ' ' + statusText : ''})`;
      }
      if (errorData) {
        errorMessage += `\nResponse: ${JSON.stringify(errorData, null, 2)}`;
      }

      throw new Error(errorMessage);
    }
  }

  /**
   * Reset the processed tickets set (call before each new extraction)
   */
  resetProcessedTickets(): void {
    this.processedTickets.clear();
  }

  /**
   * Extract ticket information and recursively fetch children
   */
  async extractTicketWithChildren(
    ticketKey: string,
    depth: number = 0
  ): Promise<ExtractedTicket> {
    // Prevent infinite loops
    if (depth > MAX_RECURSION_DEPTH) {
      throw new Error(`Maximum recursion depth (${MAX_RECURSION_DEPTH}) exceeded`);
    }

    // Prevent processing the same ticket twice
    if (this.processedTickets.has(ticketKey)) {
      throw new Error(`Circular reference detected: ${ticketKey} already processed`);
    }

    this.processedTickets.add(ticketKey);

    const ticket = await this.fetchTicket(ticketKey);

    // Extract acceptance criteria from customfield_10118
    const acceptanceCriteriaRaw = ticket.fields.customfield_10118;

    // Convert ADF to plain text for description and acceptance criteria
    const description = ticket.fields.description
      ? this.extractTextFromADF(ticket.fields.description).trim()
      : undefined;

    const acceptanceCriteria = acceptanceCriteriaRaw
      ? this.extractTextFromADF(acceptanceCriteriaRaw).trim()
      : undefined;

    const extracted: ExtractedTicket = {
      key: ticket.key,
      id: ticket.id,
      summary: ticket.fields.summary,
      description: description,
      acceptanceCriteria: acceptanceCriteria,
      status: ticket.fields.status.name,
      priority: ticket.fields.priority?.name,
      assignee: ticket.fields.assignee?.displayName,
      reporter: ticket.fields.reporter?.displayName,
      created: ticket.fields.created,
      updated: ticket.fields.updated,
      issueType: ticket.fields.issuetype.name,
      parent: ticket.fields.parent ? {
        key: ticket.fields.parent.key,
        summary: ticket.fields.parent.fields.summary,
      } : undefined,
      children: [],
      linkedIssues: [],
      depth,
    };

    // Process subtasks (old-style subtasks)
    if (ticket.fields.subtasks && ticket.fields.subtasks.length > 0) {
      for (const subtask of ticket.fields.subtasks) {
        try {
          const childTicket = await this.extractTicketWithChildren(
            subtask.key,
            depth + 1
          );
          extracted.children.push(childTicket);
        } catch (error: any) {
          console.error(`Error processing subtask ${subtask.key}:`, error.message);
        }
      }
    }

    // Process child issues (parent-child relationship)
    // Note: Using API v3 /search/jql endpoint (v2 /search has been deprecated)
    try {
      const jqlQuery = `parent = ${ticketKey}`;
      console.error(`Searching for children of ${ticketKey} using JQL: ${jqlQuery}`);

      const childrenResponse = await this.client.get('/search/jql', {
        params: {
          jql: jqlQuery,
          maxResults: 100,
          fields: 'key,summary,status',
        },
      });

      console.error(`Found ${childrenResponse.data.issues?.length || 0} children for ${ticketKey}`);

      if (childrenResponse.data.issues && childrenResponse.data.issues.length > 0) {
        for (const childIssue of childrenResponse.data.issues) {
          console.error(`Processing child: ${childIssue.key}`);
          try {
            const childTicket = await this.extractTicketWithChildren(
              childIssue.key,
              depth + 1
            );
            extracted.children.push(childTicket);
          } catch (error: any) {
            console.error(`Error processing child ${childIssue.key}:`, error.message);
          }
        }
      }
    } catch (error: any) {
      console.error(`Error fetching children for ${ticketKey}:`, error.message);
    }

    // Process linked issues (optional - can be configured)
    if (ticket.fields.issuelinks && ticket.fields.issuelinks.length > 0) {
      for (const link of ticket.fields.issuelinks) {
        const linkedIssue = link.inwardIssue || link.outwardIssue;
        if (linkedIssue) {
          extracted.linkedIssues.push({
            key: linkedIssue.key,
            summary: linkedIssue.fields.summary,
            status: linkedIssue.fields.status.name,
            linkType: link.inwardIssue ? link.type.inward : link.type.outward,
          });
        }
      }
    }

    return extracted;
  }

  /**
   * Reset the processed tickets set for a new extraction
   */
  reset(): void {
    this.processedTickets.clear();
  }

  /**
   * Update the Acceptance Criteria field for a Jira ticket in table format
   * @param ticketKey - The Jira ticket key (e.g., BAMC-8902)
   * @param acceptanceCriteria - Array of acceptance criteria objects with criteria, source, dates, and verification status
   */
  async updateAcceptanceCriteria(
    ticketKey: string,
    acceptanceCriteria: Array<{
      criteria: string;
      source: string;
      index?: number;
      createdDate?: string;
      updatedDate?: string;
      verified?: boolean;
    }>
  ): Promise<void> {
    try {
      // Create table rows from structured data
      // Use explicit index if provided (from merged criteria), otherwise use array index + 1
      const tableRows = acceptanceCriteria.map((ac, arrayIndex) => ({
        cells: [
          // Index column - use explicit index if available, otherwise use array position
          [{ type: 'paragraph', content: [{ type: 'text', text: `${ac.index !== undefined ? ac.index : arrayIndex + 1}` }] }],
          // Criteria column (Given-When-Then text)
          [{ type: 'paragraph', content: [{ type: 'text', text: ac.criteria }] }],
          // Source column
          [{ type: 'paragraph', content: [{ type: 'text', text: ac.source }] }],
          // Created Date column
          [{ type: 'paragraph', content: [{ type: 'text', text: ac.createdDate || new Date().toISOString().split('T')[0] }] }],
          // Updated Date column
          [{ type: 'paragraph', content: [{ type: 'text', text: ac.updatedDate || new Date().toISOString().split('T')[0] }] }],
          // Verified column
          [{ type: 'paragraph', content: [{ type: 'text', text: ac.verified ? 'Yes' : 'No' }] }],
        ],
      }));

      // Create ADF table structure
      const adfContent = {
        version: 1,
        type: 'doc',
        content: [
          {
            type: 'table',
            attrs: {
              isNumberColumnEnabled: false,
              layout: 'default',
            },
            content: [
              // Header row
              {
                type: 'tableRow',
                content: [
                  {
                    type: 'tableHeader',
                    content: [{ type: 'paragraph', content: [{ type: 'text', text: '#', marks: [{ type: 'strong' }] }] }],
                  },
                  {
                    type: 'tableHeader',
                    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Acceptance Criteria', marks: [{ type: 'strong' }] }] }],
                  },
                  {
                    type: 'tableHeader',
                    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Source', marks: [{ type: 'strong' }] }] }],
                  },
                  {
                    type: 'tableHeader',
                    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Created Date', marks: [{ type: 'strong' }] }] }],
                  },
                  {
                    type: 'tableHeader',
                    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Updated Date', marks: [{ type: 'strong' }] }] }],
                  },
                  {
                    type: 'tableHeader',
                    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Verified', marks: [{ type: 'strong' }] }] }],
                  },
                ],
              },
              // Data rows
              ...tableRows.map(row => ({
                type: 'tableRow',
                content: row.cells.map(cellContent => ({
                  type: 'tableCell',
                  content: cellContent,
                })),
              })),
            ],
          },
        ],
      };

      // Update the ticket with the new acceptance criteria
      await this.client.put(`/issue/${ticketKey}`, {
        fields: {
          customfield_10118: adfContent, // Acceptance Criteria field
        },
      });

      console.error(`Successfully updated acceptance criteria for ${ticketKey} with ${acceptanceCriteria.length} items in table format`);
    } catch (error: any) {
      const statusCode = error.response?.status;
      const statusText = error.response?.statusText;
      const errorData = error.response?.data;

      let errorMessage = `Failed to update acceptance criteria for ${ticketKey}: ${error.message}`;
      if (statusCode) {
        errorMessage += ` (HTTP ${statusCode}${statusText ? ' ' + statusText : ''})`;
      }
      if (errorData) {
        errorMessage += `\nResponse: ${JSON.stringify(errorData, null, 2)}`;
      }

      throw new Error(errorMessage);
    }
  }

  /**
   * Update the Acceptance Criteria field (customfield_10118) with checkboxes
   * @param ticketKey - The Jira ticket key (e.g., BAMC-8902)
   * @param acceptanceCriteria - Array of acceptance criteria objects
   */
  async updateAcceptanceCriteriaWithCheckboxes(
    ticketKey: string,
    acceptanceCriteria: Array<{
      criteria: string;
      index?: number;
      verified?: boolean;
    }>
  ): Promise<void> {
    try {
      // Create taskList items for each AC - simple format with just the criteria
      const taskItems = acceptanceCriteria.map((ac, arrayIndex) => {
        const index = ac.index !== undefined ? ac.index : arrayIndex + 1;

        return {
          type: 'taskItem',
          attrs: {
            localId: `ac-${index}-${Date.now()}`,
            state: ac.verified ? 'DONE' : 'TODO',
          },
          content: [
            {
              type: 'text',
              text: `AC-${index}: ${ac.criteria}`,
              marks: [{ type: 'strong' }],
            },
          ],
        };
      });

      // Create ADF structure with taskList
      const adfContent = {
        version: 1,
        type: 'doc',
        content: [
          {
            type: 'taskList',
            attrs: { localId: `ac-tasklist-${Date.now()}` },
            content: taskItems,
          },
        ],
      };

      // Update the Acceptance Criteria custom field
      await this.client.put(`/issue/${ticketKey}`, {
        fields: {
          customfield_10118: adfContent,
        },
      });

      console.error(`Successfully updated acceptance criteria for ${ticketKey} with ${acceptanceCriteria.length} checkbox items`);
    } catch (error: any) {
      const statusCode = error.response?.status;
      const statusText = error.response?.statusText;
      const errorData = error.response?.data;

      let errorMessage = `Failed to update acceptance criteria with checkboxes for ${ticketKey}: ${error.message}`;
      if (statusCode) {
        errorMessage += ` (HTTP ${statusCode}${statusText ? ' ' + statusText : ''})`;
      }
      if (errorData) {
        errorMessage += `\nDetails: ${JSON.stringify(errorData, null, 2)}`;
      }

      throw new Error(errorMessage);
    }
  }

  /**
   * Format extracted ticket as readable text
   */
  formatTicket(ticket: ExtractedTicket, indent: string = ''): string {
    let output = `${indent}[${ticket.key}] ${ticket.summary}\n`;
    output += `${indent}  Status: ${ticket.status}\n`;
    output += `${indent}  Type: ${ticket.issueType}\n`;
    
    if (ticket.priority) {
      output += `${indent}  Priority: ${ticket.priority}\n`;
    }
    
    if (ticket.assignee) {
      output += `${indent}  Assignee: ${ticket.assignee}\n`;
    }
    
    if (ticket.description) {
      // Description is already plain text (converted from ADF)
      const lines = ticket.description.split('\n').filter(line => line.trim());
      if (lines.length > 0) {
        output += `${indent}  Description:\n`;
        // Show first 5 lines
        const previewLines = lines.slice(0, 5);
        previewLines.forEach(line => {
          output += `${indent}    ${line.trim()}\n`;
        });
        if (lines.length > 5) {
          output += `${indent}    ... (${lines.length - 5} more lines)\n`;
        }
      }
    }

    if (ticket.acceptanceCriteria) {
      // Acceptance criteria is already plain text (converted from ADF)
      const lines = ticket.acceptanceCriteria.split('\n').filter(line => line.trim());
      if (lines.length > 0) {
        output += `${indent}  Acceptance Criteria:\n`;
        lines.forEach(line => {
          output += `${indent}    ${line.trim()}\n`;
        });
      }
    }

    if (ticket.parent) {
      output += `${indent}  Parent: [${ticket.parent.key}] ${ticket.parent.summary}\n`;
    }

    if (ticket.linkedIssues.length > 0) {
      output += `${indent}  Linked Issues:\n`;
      ticket.linkedIssues.forEach(link => {
        output += `${indent}    - [${link.key}] ${link.summary} (${link.linkType})\n`;
      });
    }

    if (ticket.children.length > 0) {
      output += `${indent}  Subtasks:\n`;
      ticket.children.forEach(child => {
        output += this.formatTicket(child, indent + '    ');
      });
    }

    return output;
  }

  /**
   * Upload a file attachment to a Jira ticket
   * @param ticketKey - The Jira ticket key (e.g., BAMC-8902)
   * @param filePath - Absolute path to the file to upload
   * @returns Attachment metadata from Jira
   */
  async uploadAttachment(ticketKey: string, filePath: string): Promise<any> {
    try {
      // Verify file exists
      if (!fs.existsSync(filePath)) {
        throw new Error(`File not found: ${filePath}`);
      }

      // Get file stats
      const stats = fs.statSync(filePath);
      if (!stats.isFile()) {
        throw new Error(`Path is not a file: ${filePath}`);
      }

      // Create form data
      const form = new FormData();
      const fileStream = fs.createReadStream(filePath);
      const originalFileName = path.basename(filePath);

      // Add timestamp to filename: filename-2024-01-26_10-30-45.ext
      const timestamp = new Date().toISOString()
        .replace(/:/g, '-')
        .replace(/\..+/, '')
        .replace('T', '_');
      const ext = path.extname(originalFileName);
      const nameWithoutExt = path.basename(originalFileName, ext);
      const fileName = `${nameWithoutExt}-${timestamp}${ext}`;

      form.append('file', fileStream, {
        filename: fileName,
        contentType: 'application/octet-stream',
      });

      // Get the auth header from the existing client
      const authHeader = this.client.defaults.headers['Authorization'];

      // Upload the file using multipart/form-data
      const response = await axios.post(
        `${this.client.defaults.baseURL}/issue/${ticketKey}/attachments`,
        form,
        {
          headers: {
            'Authorization': authHeader,
            'X-Atlassian-Token': 'no-check', // Required for Jira file uploads
            ...form.getHeaders(),
          },
          maxContentLength: Infinity,
          maxBodyLength: Infinity,
        }
      );

      return response.data;
    } catch (error: any) {
      // Provide detailed error information
      const statusCode = error.response?.status;
      const statusText = error.response?.statusText;
      const errorData = error.response?.data;

      let errorMessage = `Failed to upload attachment to ${ticketKey}: ${error.message}`;
      if (statusCode) {
        errorMessage += ` (HTTP ${statusCode}${statusText ? ' ' + statusText : ''})`;
      }
      if (errorData) {
        errorMessage += `\nResponse: ${JSON.stringify(errorData, null, 2)}`;
      }

      throw new Error(errorMessage);
    }
  }
}

