# FinCrimes MCP Workflows

A Model Context Protocol (MCP) server that provides Jira ticket extraction and workflow automation capabilities. This tool extracts complete information from Jira tickets, including all child tickets recursively, and supports automated workflows for acceptance criteria refinement and more.

## Features

- 🔄 **Recursive Extraction**: Automatically fetches all subtasks and their children
- 🔗 **Linked Issues**: Includes related tickets for full context
- 📊 **Multiple Formats**: Output as human-readable text or structured JSON
- 🛡️ **Circular Reference Protection**: Prevents infinite loops in ticket hierarchies
- ⚙️ **Configurable Depth**: Set maximum recursion depth to control extraction scope
- 🚀 **MCP Compatible**: Works with Augment Code and other MCP-compatible clients

## Installation

1. Clone the repository:
```bash
git clone https://github.com/abrigo-internal/subin-poc-mcp.git
cd subin-poc-mcp
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file from the example:
```bash
cp .env.example .env
```

4. Configure your Jira credentials in `.env`:
```env
JIRA_BASE_URL=https://your-domain.atlassian.net
JIRA_EMAIL=your-email@example.com
JIRA_API_TOKEN=your-api-token
WORKSPACE_ROOT=C:\Repos\subin-poc-mcp
MAX_RECURSION_DEPTH=10
```

### Getting Your Jira API Token

1. Go to https://id.atlassian.com/manage-profile/security/api-tokens
2. Click "Create API token"
3. Give it a name (e.g., "MCP Server")
4. Copy the token and paste it into your `.env` file

5. Build the project:
```bash
npm run build
```

## Usage

### As an MCP Server

Add this server to Augment Code in VS Code.

#### Augment Code (Recommended for VS Code)

**Option 1: Using the Settings Panel (Easiest)**

1. Open VS Code with Augment extension
2. Open Augment Settings (gear icon in Augment panel)
3. Go to MCP section → Click **+** button
4. Configure:
   - **Name**: `fincrimes-mcp-workflows`
   - **Command**: `node`
   - **Args**: Full path to `dist/index.js`
   - **Environment Variables**: Add your Jira credentials (see `.env.example`)
5. Save and start using!

**Option 2: Import from JSON**

In Augment Settings → MCP section → **Import from JSON**, paste:

```json
{
  "mcpServers": {
    "fincrimes-mcp-workflows": {
      "command": "node",
      "args": ["C:\\full\\path\\to\\subin-poc-mcp\\dist\\index.js"],
      "env": {
        "JIRA_BASE_URL": "https://your-company.atlassian.net",
        "JIRA_EMAIL": "your.email@company.com",
        "JIRA_API_TOKEN": "your_token_here",
        "WORKSPACE_ROOT": "C:\\full\\path\\to\\subin-poc-mcp",
        "MAX_RECURSION_DEPTH": "10"
      }
    }
  }
}
```



### Available Tools

#### 1. `get_jira_ticket_recursive`

Gets complete information from a Jira ticket and its children recursively.

**Parameters:**
- `ticket_key` (required): The Jira ticket key (e.g., "PROJ-123")
- `include_linked` (optional): Whether to include linked issues (default: true)
- `format` (optional): Output format - "text" or "json" (default: "text")

**Example usage in Augment:**
```
Extract all information from ticket PROJ-123 and its children
```

#### 2. `get_jira_ticket`

Fetches basic information about a single Jira ticket without recursively fetching children.

**Parameters:**
- `ticket_key` (required): The Jira ticket key (e.g., "PROJ-123")

**Example usage in Augment:**
```
Get basic info for ticket PROJ-456
```

## Output Format

### Text Format (Default)
```
[PROJ-123] Main Epic Title
  Status: In Progress
  Type: Epic
  Priority: High
  Assignee: John Doe
  Description: This is the main epic...
  Linked Issues:
    - [PROJ-100] Related Feature (relates to)
  Subtasks:
    [PROJ-124] Subtask 1
      Status: Done
      Type: Task
      Assignee: Jane Smith
      Subtasks:
        [PROJ-125] Sub-subtask
          Status: In Progress
          Type: Sub-task
```

### JSON Format
```json
{
  "key": "PROJ-123",
  "id": "10001",
  "summary": "Main Epic Title",
  "status": "In Progress",
  "issueType": "Epic",
  "children": [
    {
      "key": "PROJ-124",
      "summary": "Subtask 1",
      "children": [...]
    }
  ],
  "linkedIssues": [...],
  "depth": 0
}
```

## Development

### Build
```bash
npm run build
```

### Watch mode (for development)
```bash
npm run dev
```

### Run directly
```bash
npm start
```

## Configuration

### Environment Variables

- `JIRA_BASE_URL`: Your Jira instance URL (e.g., https://company.atlassian.net)
- `JIRA_EMAIL`: Your Jira account email
- `JIRA_API_TOKEN`: Your Jira API token
- `WORKSPACE_ROOT`: Absolute path to your workspace directory (required)
- `MAX_RECURSION_DEPTH`: Maximum depth for recursive ticket extraction (default: 10)

## Architecture

```
src/
├── index.ts          # MCP server implementation
├── jira-client.ts    # Jira API client with recursive extraction
└── types.ts          # TypeScript type definitions
```

## Error Handling

The server includes robust error handling for:
- Invalid ticket keys
- Circular references in ticket hierarchies
- Maximum recursion depth exceeded
- API authentication failures
- Network errors

## Security

- API tokens are stored in environment variables (never in code)
- Uses Basic Authentication with Jira API
- No sensitive data is logged or stored

## License

MIT

## Author

Subin Silwal (subin.silwal@abrigo.com)

## Contributing

This is a proof of concept repository. For contributions or issues, please contact the author.

