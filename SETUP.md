# Setup Guide

## Quick Start

### 1. Prerequisites
- Node.js 18+ installed
- A Jira account with API access
- Augment Code extension for VS Code

### 2. Installation Steps

```bash
# Clone the repository
git clone https://github.com/abrigo-internal/subin-poc-mcp.git
cd subin-poc-mcp

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env with your Jira credentials
# (Use your favorite text editor)

# Build the project
npm run build
```

### 3. Get Your Jira API Token

1. Visit: https://id.atlassian.com/manage-profile/security/api-tokens
2. Click **"Create API token"**
3. Name it (e.g., "MCP Server")
4. Copy the generated token
5. Paste it into your `.env` file as `JIRA_API_TOKEN`

### 4. Configure Your Jira Details

Edit `.env`:
```env
JIRA_BASE_URL=https://your-company.atlassian.net
JIRA_EMAIL=your.email@company.com
JIRA_API_TOKEN=your_token_here
WORKSPACE_ROOT=C:\Repos\subin-poc-mcp
MAX_RECURSION_DEPTH=10
```

### 5. Test the Server

```bash
# Run the server directly to test
npm start
```

The server should start without errors. Press Ctrl+C to stop.

### 6. Configure Augment Code

1. Open VS Code with the Augment extension installed
2. Open the Augment panel (sidebar)
3. Click the **Settings** icon (gear) in the upper right
4. Scroll to the **MCP** section
5. Click the **+** button to add a new MCP server
6. Fill in the configuration:
   - **Name**: `fincrimes-mcp-workflows`
   - **Command**: `node`
   - **Args**: Add each argument separately:
     - Click "+ Add arg" and enter the full path to `dist/index.js`
     - Example: `C:\Repos\subin-poc-mcp\dist\index.js` (Windows)
     - Example: `/Users/username/subin-poc-mcp/dist/index.js` (macOS/Linux)
   - **Environment Variables**: Click "+ Add env var" for each:
     - `JIRA_BASE_URL` = `https://your-company.atlassian.net`
     - `JIRA_EMAIL` = `your.email@company.com`
     - `JIRA_API_TOKEN` = `your_token_here`
     - `WORKSPACE_ROOT` = `C:\Repos\subin-poc-mcp` (your workspace path)
     - `MAX_RECURSION_DEPTH` = `10`
7. Click **Save**
8. The server should now appear in your MCP servers list

**Alternative: Import from JSON in Augment**

1. In the Augment Settings Panel, go to the MCP section
2. Click **Import from JSON**
3. Paste this configuration (update paths and credentials):

```json
{
  "mcpServers": {
    "fincrimes-mcp-workflows": {
      "command": "node",
      "args": ["C:\\Repos\\subin-poc-mcp\\dist\\index.js"],
      "env": {
        "JIRA_BASE_URL": "https://your-company.atlassian.net",
        "JIRA_EMAIL": "your.email@company.com",
        "JIRA_API_TOKEN": "your_token_here",
        "WORKSPACE_ROOT": "C:\\Repos\\subin-poc-mcp",
        "MAX_RECURSION_DEPTH": "10"
      }
    }
  }
}
```

4. Click **Save**

### 7. Verify Installation

Open the Augment Agent panel and try asking:
```
Extract all information from Jira ticket [YOUR-TICKET-KEY]
```

Replace `[YOUR-TICKET-KEY]` with an actual ticket from your Jira instance.

## Troubleshooting

### "Authentication failed"
- Verify your `JIRA_EMAIL` and `JIRA_API_TOKEN` are correct
- Make sure your API token hasn't expired
- Check that your Jira account has permission to view the tickets

### "Cannot find module"
- Run `npm run build` to compile TypeScript
- Verify the path in your MCP config points to `dist/index.js`

### "Maximum recursion depth exceeded"
- Increase `MAX_RECURSION_DEPTH` in your `.env` file
- Or reduce the depth if you're hitting performance issues

### Server not appearing in Augment
- Check that the server appears in the MCP section of Settings
- Verify the command path is absolute and correct
- Look for error indicators next to the server name
- Check the Augment output panel for error messages
- Try removing and re-adding the server
- Restart VS Code if needed

### "Circular reference detected"
- This is a safety feature to prevent infinite loops
- The ticket hierarchy has a circular dependency
- Review your Jira ticket structure

## Advanced Configuration

### Custom Fields
To extract custom Jira fields, modify `src/jira-client.ts` and add the fields to the `ExtractedTicket` interface in `src/types.ts`.

### Different Output Formats
You can extend the `formatTicket` method in `src/jira-client.ts` to support additional output formats (Markdown, HTML, etc.).

### Performance Tuning
- Reduce `MAX_RECURSION_DEPTH` for faster queries
- Modify the API request to fetch only specific fields
- Implement caching for frequently accessed tickets

## Support

For issues or questions, contact: subin.silwal@abrigo.com

