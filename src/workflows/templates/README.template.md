# Acceptance Criteria Refinement Workflow: {{JIRA_ID}}

This directory contains the workflow for analyzing and refining acceptance criteria for Jira issue {{JIRA_ID}}.

## Quick Start

### Initialize Workflow
```bash
# Already done! This workflow was initialized for {{JIRA_ID}}
```

### Check Status
```bash
cat workflow-state.json
```

### Run Next Step
Ask the AI assistant:
```
"Run the next pending step in the AC refinement workflow for {{JIRA_ID}}"
```

Or run a specific step:
```
"Run step 2 of the AC refinement workflow for {{JIRA_ID}}"
```

## Directory Structure

```
.fincrimes-mcp-workflows/ac-refinement/{{JIRA_ID}}/
├── README.md                          # This file
├── workflow-state.json                # Workflow progress tracker
├── raw/                               # Step 1: Raw Jira extractions
│   └── {{JIRA_ID}}.json              # Complete ticket data with ACs
├── analysis/                          # Steps 2-3: AC analysis
│   ├── ac-extraction.json            # All ACs extracted
│   └── ac-quality-report.json        # Quality assessment
└── generated/                         # Steps 4+: Generated artifacts
    ├── ac-improvements/              # Suggested improvements
    │   └── {{JIRA_ID}}-suggestions.md
    ├── docs/
    │   └── {{JIRA_ID}}-ac-report.md
    └── reports/
        └── ac-coverage.md
```

## Workflow Steps

See `workflow-state.json` for complete step definitions and dependencies.

## Customization

### Add a Step
Edit `workflow-state.json` and add:
```json
"11_custom_step": {
  "name": "My Custom Step",
  "description": "What it does",
  "status": "pending",
  "output_file": ".jira-sync/custom/output.json",
  "depends_on": ["previous_step_id"]
}
```

### Skip a Step
```json
"5_add_code_comments": {
  "status": "skipped",
  "skip_reason": "Not needed"
}
```

### Modify Dependencies
Change the `depends_on` array for any step.

## Best Practices

1. **Don't commit `.fincrimes-mcp-workflows/` to git** - Add to `.gitignore`
2. **Commit final artifacts** - Move important docs to your project docs
3. **Review intermediate results** - Check outputs before proceeding
4. **Update status** - Mark steps as complete/in_progress/failed

## Need Help?

Ask the AI assistant:
- "Show me the workflow status for {{JIRA_ID}}"
- "Run step X of the AC refinement workflow for {{JIRA_ID}}"
- "What acceptance criteria issues were found?"
- "Generate AC improvement suggestions"

---

**Workflow ID:** {{WORKFLOW_ID}}
**Jira Issue:** {{JIRA_ID}}
**Created:** {{CREATED_AT}}

