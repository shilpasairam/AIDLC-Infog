# FinCrimes MCP Workflows

A Model Context Protocol (MCP) server that provides workflow automation capabilities for FinCrimes development teams. This server integrates with Jira and provides tools for ticket management, workflow orchestration, and automated development processes.

## Features

- 🔄 **Workflow Automation**: Automated, repeatable workflows for common development tasks
- 📋 **Ticket Management**: Extract and manage Jira tickets with full context and hierarchy
- 🔗 **Integration Ready**: Seamlessly integrates with Jira and your development workspace
- 📊 **Flexible Output**: Support for multiple output formats (text, JSON)
- 🛡️ **Robust Error Handling**: Built-in protection against circular references and edge cases
- 🚀 **MCP Compatible**: Works with Augment Code and other MCP-compatible AI assistants

## Prerequisites

- Node.js 22+ installed
- A Jira account with API access
- Augment Code extension for VS Code
- Access to Abrigo npm registry

## Installation

### 1. Configure npm Registry

Set your npm registry to use Abrigo's Artifactory:

```bash
npm config set registry https://artifactory.abrigo.com/artifactory/api/npm/npm-fincrimes-dev-virtual/
```

### 2. Get Your Jira API Token

1. Visit: https://id.atlassian.com/manage-profile/security/api-tokens
2. Click **"Create API token"**
3. Name it (e.g., "MCP Server")
4. Copy the generated token

### 3. Install via Augment Code

The package is installed automatically by Augment Code when you configure the MCP server. See [MCP Server Setup](#mcp-server-setup) below for configuration instructions.

## MCP Server Setup

### Augment Code Configuration

**Using Import from JSON (Recommended)**

1. Open VS Code with the Augment extension installed
2. Open Augment Settings (gear icon in Augment panel)
3. Go to the **MCP** section
4. Click **Import from JSON**
5. Paste this configuration (update with your credentials):

```json
{
  "mcpServers": {
    "fincrimes-mcp-workflows": {
      "command": "npx",
      "args": ["-y", "@abrigo/fincrimes-mcp-workflows@latest"],
      "env": {
        "JIRA_EMAIL": "your-email@abrigo.com",
        "JIRA_API_TOKEN": "your_jira_api_token_here",
        "WORKSPACE_ROOT": "C:\\Repos\\repo-that-you-are-working-on"
      }
    }
  }
}
```

**Configuration Notes:**
- Replace `your-email@abrigo.com` with your Jira email
- Replace `your_jira_api_token_here` with your Jira API token (from step 2 above)
- Replace `C:\\Repos\\repo-that-you-are-working-on` with the path to the repository you're working on

6. Click **Save**
7. The package will be automatically downloaded and installed via `npx` when first used

### Verify Installation

Open the Augment Agent panel and try asking:
```
Extract all information from Jira ticket [YOUR-TICKET-KEY]
```

Replace `[YOUR-TICKET-KEY]` with an actual ticket from your Jira instance.

## Available Tools

The server provides various tools for workflow automation and ticket management. Tools are dynamically loaded and workflow-agnostic.

### Jira Integration Tools

- **`jira__get_ticket_recursive`**: Extract complete ticket information including all child tickets and linked issues
- **`jira__get_ticket`**: Fetch basic information about a single ticket
- **`jira__merge_acceptance_criteria`**: Merge newly generated criteria with existing Jira content
- **`jira__publish_acceptance_criteria`**: Publish formatted criteria to Jira tickets
- **`jira__read_checkbox_verification`**: Read verification status from Jira

### Orchestration Tools

- **`start_workflow_ac_refinement`**: Start an Acceptance Criteria Refinement workflow for a Jira issue
- **`workflow_state__get_status`**: Get the current status and progress of a workflow
- **`workflow_state__begin_step`**: Start executing a workflow step
- **`workflow_state__complete_step`**: Mark a workflow step as completed
- **`workflow_state__fail_step`**: Mark a workflow step as failed

For detailed tool documentation, see the [Tools Documentation](src/tools/README.md).

## Development

For contributors who want to develop or modify the package, see [CONTRIBUTING.md](CONTRIBUTING.md) for detailed setup instructions.

## Architecture

```
src/
├── index.ts                    # MCP server entry point
├── services/                   # Domain services and external integrations
│   ├── jira/                  # Jira service
│   │   ├── jira-client.ts     # Jira API client
│   │   ├── types.ts           # Jira type definitions
│   │   └── tools/             # Jira-related tools
│   └── workflow/              # Workflow service
│       ├── config/            # Workflow configuration
│       ├── types/             # Workflow type definitions
│       ├── schemas.ts         # Workflow schemas
│       ├── workflow-factories/# Workflow factory functions
│       └── workflow-management/# Workflow execution logic
├── orchestration/              # Workflow orchestration
│   └── tools/                 # Orchestration tools
├── tools/                      # MCP tool implementations
│   └── index.ts               # Tool registry
└── config/                     # Configuration management
    └── env-variables.ts       # Environment variable definitions
```

## Troubleshooting

### "Authentication failed"
- Verify your `JIRA_EMAIL` and `JIRA_API_TOKEN` are correct
- Make sure your API token hasn't expired
- Check that your Jira account has permission to view the tickets

### Server not appearing in Augment
- Check that the server appears in the MCP section of Settings
- Verify the npm registry is configured correctly
- Look for error indicators next to the server name
- Check the Augment output panel for error messages
- Try removing and re-adding the server
- Restart VS Code if needed

## Security

- API tokens are stored in environment variables (never in code)
- Uses secure authentication with external services
- No sensitive data is logged or stored
- Workflow outputs are stored locally in workspace directory

## Additional Resources

- [Contributing Guidelines](CONTRIBUTING.md) - How to contribute to this project
- [Workflow Documentation](src/workflows/README.md) - Guide to creating and managing workflows
- [Tools Documentation](src/tools/README.md) - Complete tool reference

## License

MIT

## Author

Subin Silwal (subin.silwal@abrigo.com)

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for detailed guidelines on how to contribute to this project.

