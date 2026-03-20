import { Tool } from '@modelcontextprotocol/sdk/types.js';
import { ToolDefinition, ToolHandler } from '@/tools/types.js';
import { JIRA_TOOL_NAMES } from '@/tools/toolnames.js';
import { z } from 'zod';
import * as path from 'path';

/**
 * Zod schema for jira__upload_file parameters
 */
const JiraUploadFileParamsSchema = z.object({
  jira_id: z.string().describe('The Jira ticket key (e.g., PROJ-123)'),
  file_path: z.string().describe('Absolute path to the file to upload'),
});

/**
 * Inferred TypeScript type from Zod schema
 */
type JiraUploadFileParams = z.infer<typeof JiraUploadFileParamsSchema>;

/**
 * Tool: jira__upload_file
 */
export const tool: Tool = {
  name: JIRA_TOOL_NAMES.UPLOAD_FILE,
  description:
    'Upload a file attachment to a Jira ticket. ' +
    'This tool accepts an absolute file path and uploads the file to the specified Jira issue. ' +
    'The file will appear in the Attachments section of the ticket.',
  inputSchema: z.toJSONSchema(JiraUploadFileParamsSchema) as any,
};

export const handler: ToolHandler = async (args, context) => {
  // Parse and validate with Zod
  const { jira_id, file_path } = JiraUploadFileParamsSchema.parse(args);

  // Upload the file
  const result = await context.jiraClient.uploadAttachment(jira_id, file_path);

  // Extract attachment information from the response
  const attachments = Array.isArray(result) ? result : [result];
  const attachmentInfo = attachments.map((att: any) => ({
    id: att.id,
    filename: att.filename,
    size: att.size,
    mimeType: att.mimeType,
    created: att.created,
    author: att.author?.displayName || att.author?.emailAddress,
    self: att.self,
  }));

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify({
          jira_id,
          file_path: path.basename(file_path),
          message: 'File uploaded successfully',
          attachments: attachmentInfo,
        }, null, 2),
      },
    ],
  };
};

export const toolDefinition: ToolDefinition = {
  tool,
  handler,
};

/**
 * Create an AI prompt for using the jira__upload_file tool
 * @param instruction - Custom instruction describing what to do with the tool
 * @param params - Tool parameters (jira_id, file_path)
 * @param notes - Optional additional notes or context
 * @returns Formatted AI prompt string
 */
export function createAIPrompt(
  instruction: string,
  params: JiraUploadFileParams,
  notes?: string
): string {
  let prompt = `${instruction}

Tool: ${tool.name}
Parameters:
  - jira_id: ${params.jira_id}
  - file_path: ${params.file_path}

This tool will upload the specified file to the Jira ticket as an attachment.
The file must exist at the specified absolute path.
`;

  if (notes) {
    prompt += `\nAdditional Notes:\n${notes}\n`;
  }

  return prompt;
}

