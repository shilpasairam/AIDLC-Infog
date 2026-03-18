#!/usr/bin/env node

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from '@modelcontextprotocol/sdk/types.js';
import dotenv from 'dotenv';
import { JiraClient } from './clients/jira-client.js';
import { JiraConfig } from './clients/types.js';
import { WorkflowInitializer } from './workflows/workflow-init.js';
import { WorkflowExecutor } from './workflows/workflow-executor.js';

// Load environment variables
dotenv.config();

// Validate required environment variables
const requiredEnvVars = ['JIRA_BASE_URL', 'JIRA_EMAIL', 'JIRA_API_TOKEN'];
for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`Error: ${envVar} is not set in environment variables`);
    process.exit(1);
  }
}

// Initialize Jira configuration
const jiraConfig: JiraConfig = {
  baseUrl: process.env.JIRA_BASE_URL!,
  email: process.env.JIRA_EMAIL!,
  apiToken: process.env.JIRA_API_TOKEN!,
  maxDepth: parseInt(process.env.MAX_RECURSION_DEPTH || '10', 10),
};

// Create Jira client
const jiraClient = new JiraClient(jiraConfig);

// Create workflow initializer
const workflowInitializer = new WorkflowInitializer();

// Define available tools
const TOOLS: Tool[] = [
  {
    name: 'extract_jira_ticket',
    description: 
      'Extract complete information from a Jira ticket including all child tickets recursively. ' +
      'This tool fetches the ticket details, all subtasks, and their children up to a maximum depth. ' +
      'It also includes linked issues for context.',
    inputSchema: {
      type: 'object',
      properties: {
        ticket_key: {
          type: 'string',
          description: 'The Jira ticket key (e.g., PROJ-123)',
        },
        include_linked: {
          type: 'boolean',
          description: 'Whether to include linked issues in the output (default: true)',
          default: true,
        },
        format: {
          type: 'string',
          enum: ['text', 'json'],
          description: 'Output format: "text" for human-readable or "json" for structured data (default: text)',
          default: 'text',
        },
      },
      required: ['ticket_key'],
    },
  },
  {
    name: 'get_jira_ticket',
    description:
      'Fetch basic information about a single Jira ticket without recursively fetching children. ' +
      'Use this for quick lookups when you don\'t need the full hierarchy.',
    inputSchema: {
      type: 'object',
      properties: {
        ticket_key: {
          type: 'string',
          description: 'The Jira ticket key (e.g., PROJ-123)',
        },
      },
      required: ['ticket_key'],
    },
  },
  {
    name: 'initialize_workflow',
    description:
      'Initialize a new Acceptance Criteria Refinement workflow for any Jira issue (Epic, Story, Task, Bug, etc.). ' +
      'Creates directory structure, workflow state file, and templates for analyzing and improving acceptance criteria.',
    inputSchema: {
      type: 'object',
      properties: {
        jira_id: {
          type: 'string',
          description: 'The Jira issue ID (e.g., BAMC-8902, BAMC-10999)',
        },
        workspace_root: {
          type: 'string',
          description: 'Workspace root directory (default: current directory)',
        },
      },
      required: ['jira_id'],
    },
  },
  {
    name: 'get_workflow_status',
    description:
      'Get the current status of a workflow including progress, completed steps, and pending steps.',
    inputSchema: {
      type: 'object',
      properties: {
        jira_id: {
          type: 'string',
          description: 'The Jira issue ID (e.g., BAMC-8902, BAMC-10999)',
        },
        workspace_root: {
          type: 'string',
          description: 'Workspace root directory (default: current directory)',
        },
      },
      required: ['jira_id'],
    },
  },
  {
    name: 'update_workflow_step',
    description:
      'DEPRECATED: Use execute_workflow_step instead. This tool directly updates step status without proper validation.',
    inputSchema: {
      type: 'object',
      properties: {
        jira_id: {
          type: 'string',
          description: 'The Jira issue ID (e.g., BAMC-8902, BAMC-10999)',
        },
        step_id: {
          type: 'string',
          description: 'Step ID (e.g., 1_extract_jira, 2_analyze_codebase)',
        },
        status: {
          type: 'string',
          enum: ['pending', 'in_progress', 'completed', 'failed', 'skipped'],
          description: 'New status for the step',
        },
        error: {
          type: 'string',
          description: 'Error message if status is failed',
        },
        workspace_root: {
          type: 'string',
          description: 'Workspace root directory (default: current directory)',
        },
      },
      required: ['jira_id', 'step_id', 'status'],
    },
  },
  {
    name: 'begin_workflow_step',
    description:
      'Begin executing a workflow step. This validates dependencies, marks the step as in_progress, ' +
      'and returns the correct output path where the step result should be saved. ' +
      'Use this before executing step logic, then use complete_workflow_step when done.',
    inputSchema: {
      type: 'object',
      properties: {
        jira_id: {
          type: 'string',
          description: 'The Jira issue ID (e.g., BAMC-8902, BAMC-10999)',
        },
        step_id: {
          type: 'string',
          description: 'Step ID (e.g., 1_extract_jira, 2_extract_acceptance_criteria)',
        },
        workspace_root: {
          type: 'string',
          description: 'Workspace root directory (default: current directory)',
        },
      },
      required: ['jira_id', 'step_id'],
    },
  },
  {
    name: 'complete_workflow_step',
    description:
      'Complete a workflow step. This validates that the output file exists at the correct path, ' +
      'marks the step as completed, and updates workflow progress. ' +
      'Must be called after begin_workflow_step and after saving the step output.',
    inputSchema: {
      type: 'object',
      properties: {
        jira_id: {
          type: 'string',
          description: 'The Jira issue ID (e.g., BAMC-8902, BAMC-10999)',
        },
        step_id: {
          type: 'string',
          description: 'Step ID (e.g., 1_extract_jira, 2_extract_acceptance_criteria)',
        },
        workspace_root: {
          type: 'string',
          description: 'Workspace root directory (default: current directory)',
        },
      },
      required: ['jira_id', 'step_id'],
    },
  },
  {
    name: 'get_step_output_path',
    description:
      'Get the correct output path for a workflow step without starting it. ' +
      'Use this to check where a step\'s output should be saved.',
    inputSchema: {
      type: 'object',
      properties: {
        jira_id: {
          type: 'string',
          description: 'The Jira issue ID (e.g., BAMC-8902, BAMC-10999)',
        },
        step_id: {
          type: 'string',
          description: 'Step ID (e.g., 1_extract_jira, 2_extract_acceptance_criteria)',
        },
        workspace_root: {
          type: 'string',
          description: 'Workspace root directory (default: current directory)',
        },
      },
      required: ['jira_id', 'step_id'],
    },
  },
];

// Create MCP server
const server = new Server(
  {
    name: 'jira-ticket-extractor',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Handle tool listing
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: TOOLS,
  };
});

// Handle tool execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === 'extract_jira_ticket') {
      const ticketKey = args?.ticket_key as string;
      const format = (args?.format as string) || 'text';

      if (!ticketKey) {
        throw new Error('ticket_key is required');
      }

      // Reset processed tickets for new extraction
      jiraClient.resetProcessedTickets();

      // Extract ticket with children
      const extractedTicket = await jiraClient.extractTicketWithChildren(ticketKey);

      if (format === 'json') {
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(extractedTicket, null, 2),
            },
          ],
        };
      } else {
        const formattedText = jiraClient.formatTicket(extractedTicket);
        return {
          content: [
            {
              type: 'text',
              text: formattedText,
            },
          ],
        };
      }
    } else if (name === 'get_jira_ticket') {
      const ticketKey = args?.ticket_key as string;

      if (!ticketKey) {
        throw new Error('ticket_key is required');
      }

      const ticket = await jiraClient.fetchTicket(ticketKey);

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(ticket, null, 2),
          },
        ],
      };
    } else if (name === 'initialize_workflow') {
      const jiraId = args?.jira_id as string;
      const workspaceRoot = (args?.workspace_root as string) || process.cwd();

      if (!jiraId) {
        throw new Error('jira_id is required');
      }

      const syncDir = await workflowInitializer.initializeWorkflow({
        jiraId,
        workspaceRoot,
        workflowType: 'ac-refinement',
      });

      return {
        content: [
          {
            type: 'text',
            text: `Acceptance Criteria Refinement Workflow initialized successfully!\n\n` +
                  `Jira Issue: ${jiraId}\n` +
                  `Location: ${syncDir}\n\n` +
                  `This workflow will help you:\n` +
                  `- Extract and analyze acceptance criteria\n` +
                  `- Identify ambiguous or missing ACs\n` +
                  `- Generate improvement suggestions\n` +
                  `- Validate ACs against code implementation\n\n` +
                  `Next steps:\n` +
                  `1. Check the workflow state: ${syncDir}/workflow-state.json\n` +
                  `2. Review the README: ${syncDir}/README.md\n` +
                  `3. Run step 1: Extract Jira data`,
          },
        ],
      };
    } else if (name === 'get_workflow_status') {
      const jiraId = args?.jira_id as string;
      const workspaceRoot = (args?.workspace_root as string) || process.cwd();

      if (!jiraId) {
        throw new Error('jira_id is required');
      }

      const state = workflowInitializer.loadWorkflowState(workspaceRoot, 'ac-refinement', jiraId);

      if (!state) {
        throw new Error(`No workflow found for ${jiraId}. Initialize a workflow first using initialize_workflow.`);
      }

      const completedSteps = Object.entries(state.steps)
        .filter(([_, step]: [string, any]) => step.status === 'completed')
        .map(([id, step]: [string, any]) => `  ✅ ${id}: ${step.name}`);

      const inProgressSteps = Object.entries(state.steps)
        .filter(([_, step]: [string, any]) => step.status === 'in_progress')
        .map(([id, step]: [string, any]) => `  🔄 ${id}: ${step.name}`);

      const pendingSteps = Object.entries(state.steps)
        .filter(([_, step]: [string, any]) => step.status === 'pending')
        .map(([id, step]: [string, any]) => `  ⏳ ${id}: ${step.name}`);

      const failedSteps = Object.entries(state.steps)
        .filter(([_, step]: [string, any]) => step.status === 'failed')
        .map(([id, step]: [string, any]) => `  ❌ ${id}: ${step.name}${step.error ? ` (${step.error})` : ''}`);

      return {
        content: [
          {
            type: 'text',
            text: `Workflow Status: ${state.workflow_id}\n` +
                  `Jira ID: ${state.jira_id || state.epic_key || 'N/A'}\n` +
                  `Type: ${state.workflow_type}\n` +
                  `Progress: ${state.metadata.progress_percentage}% (${state.metadata.completed_steps}/${state.metadata.total_steps} steps)\n\n` +
                  (completedSteps.length > 0 ? `Completed Steps:\n${completedSteps.join('\n')}\n\n` : '') +
                  (inProgressSteps.length > 0 ? `In Progress:\n${inProgressSteps.join('\n')}\n\n` : '') +
                  (pendingSteps.length > 0 ? `Pending Steps:\n${pendingSteps.join('\n')}\n\n` : '') +
                  (failedSteps.length > 0 ? `Failed Steps:\n${failedSteps.join('\n')}\n\n` : '') +
                  `\nFull state: ${workspaceRoot}/.fincrimes-mcp-workflows/ac-refinement/${jiraId}/workflow-state.json`,
          },
        ],
      };
    } else if (name === 'update_workflow_step') {
      const jiraId = args?.jira_id as string;
      const stepId = args?.step_id as string;
      const status = args?.status as string;
      const error = args?.error as string | undefined;
      const workspaceRoot = (args?.workspace_root as string) || process.cwd();

      if (!jiraId || !stepId || !status) {
        throw new Error('jira_id, step_id and status are required');
      }

      const updates: any = { status };
      if (status === 'completed') {
        updates.completed_at = new Date().toISOString();
      }
      if (error) {
        updates.error = error;
      }

      workflowInitializer.updateWorkflowState(workspaceRoot, 'ac-refinement', jiraId, stepId, updates);

      const state = workflowInitializer.loadWorkflowState(workspaceRoot, 'ac-refinement', jiraId);

      return {
        content: [
          {
            type: 'text',
            text: `⚠️  DEPRECATED: Use begin_workflow_step and complete_workflow_step instead.\n\n` +
                  `Step updated successfully!\n\n` +
                  `Step: ${stepId}\n` +
                  `Status: ${status}\n` +
                  `Progress: ${state.metadata.progress_percentage}% (${state.metadata.completed_steps}/${state.metadata.total_steps} steps)`,
          },
        ],
      };
    } else if (name === 'begin_workflow_step') {
      const jiraId = args?.jira_id as string;
      const stepId = args?.step_id as string;
      const workspaceRoot = (args?.workspace_root as string) || process.cwd();

      if (!jiraId || !stepId) {
        throw new Error('jira_id and step_id are required');
      }

      const executor = new WorkflowExecutor(workspaceRoot, 'ac-refinement', jiraId);
      const context = await executor.beginStep(stepId);

      return {
        content: [
          {
            type: 'text',
            text: `✅ Step started: ${stepId}\n\n` +
                  `Step Name: ${context.stepInfo.name}\n` +
                  `Description: ${context.stepInfo.description}\n\n` +
                  `📁 Output Path (relative): ${context.outputPath}\n` +
                  `📁 Output Path (absolute): ${context.fullOutputPath}\n\n` +
                  `Next Steps:\n` +
                  `1. Execute your step logic\n` +
                  `2. Save the output to: ${context.fullOutputPath}\n` +
                  `3. Call complete_workflow_step with jira_id="${jiraId}" and step_id="${stepId}"`,
          },
        ],
      };
    } else if (name === 'complete_workflow_step') {
      const jiraId = args?.jira_id as string;
      const stepId = args?.step_id as string;
      const workspaceRoot = (args?.workspace_root as string) || process.cwd();

      if (!jiraId || !stepId) {
        throw new Error('jira_id and step_id are required');
      }

      const executor = new WorkflowExecutor(workspaceRoot, 'ac-refinement', jiraId);
      const paths = executor.getOutputPath(stepId);

      // Create a minimal context for completeStep
      const context = {
        stepId,
        stepInfo: executor.getStepInfo(stepId),
        outputPath: paths.relative,
        fullOutputPath: paths.absolute,
        workflowDir: workspaceRoot + '/.fincrimes-mcp-workflows/ac-refinement/' + jiraId,
      };

      const state = await executor.completeStep(context);

      return {
        content: [
          {
            type: 'text',
            text: `✅ Step completed: ${stepId}\n\n` +
                  `Progress: ${state.metadata.progress_percentage}% (${state.metadata.completed_steps}/${state.metadata.total_steps} steps)\n\n` +
                  `Output saved to: ${paths.relative}`,
          },
        ],
      };
    } else if (name === 'get_step_output_path') {
      const jiraId = args?.jira_id as string;
      const stepId = args?.step_id as string;
      const workspaceRoot = (args?.workspace_root as string) || process.cwd();

      if (!jiraId || !stepId) {
        throw new Error('jira_id and step_id are required');
      }

      const executor = new WorkflowExecutor(workspaceRoot, 'ac-refinement', jiraId);
      const paths = executor.getOutputPath(stepId);
      const stepInfo = executor.getStepInfo(stepId);

      return {
        content: [
          {
            type: 'text',
            text: `Step: ${stepId}\n` +
                  `Name: ${stepInfo.name}\n` +
                  `Status: ${stepInfo.status}\n\n` +
                  `📁 Relative Path: ${paths.relative}\n` +
                  `📁 Absolute Path: ${paths.absolute}\n\n` +
                  `Dependencies: ${stepInfo.depends_on?.join(', ') || 'None'}`,
          },
        ],
      };
    } else {
      throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error: any) {
    return {
      content: [
        {
          type: 'text',
          text: `Error: ${error.message}`,
        },
      ],
      isError: true,
    };
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Jira Ticket Extractor MCP Server running on stdio');
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});

