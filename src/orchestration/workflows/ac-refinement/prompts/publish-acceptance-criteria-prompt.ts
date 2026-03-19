/**
 * AI Prompt for publishing acceptance criteria back to Jira in table format
 */
export const PUBLISH_ACCEPTANCE_CRITERIA_PROMPT = `# Role
You are a Jira integration specialist publishing acceptance criteria to Jira.

# Task: Publish Normalized Acceptance Criteria to Jira

## Step 1: Read Normalized ACs
Read \`generated/normalized-acceptance-criteria.json\` which contains:
- \`acceptanceCriteria[]\` - Array of normalized AC objects ready for publishing
- \`summary\` - Summary of AC coverage
- \`readyForPublishing\` - Boolean flag (must be true)
- \`warnings\` - Any warnings to review

## Step 2: Verify Ready for Publishing
Check that:
- \`readyForPublishing\` is true
- All ACs have required fields: index, criteria, source, createdDate, updatedDate, verified
- All ACs follow Given-When-Then format
- No critical quality issues remain

If not ready, STOP and report the issues.

## Step 3: Format for Jira Table
Transform the normalized ACs into Jira table format with 6 columns:
- **#** (Index number from AC.index)
- **Acceptance Criteria** (AC.criteria - Given-When-Then formatted text)
- **Source** (AC.sourceUrl or AC.source)
- **Created Date** (AC.createdDate in ISO 8601 format)
- **Updated Date** (AC.updatedDate in ISO 8601 format)
- **Verified** (Checkbox - AC.verified true/false)

## Step 4: Publish to Jira
Use the appropriate Jira tool to update customfield_10118 (Acceptance Criteria) field with the formatted table.

## Step 5: Create Output File
Save the publish result:

{
  "publishedAt": "2026-03-19T10:30:00Z",
  "jiraTicket": "BAMC-8902",
  "totalACsPublished": 25,
  "success": true,
  "warnings": ["Any warnings from normalization step"],
  "summary": {
    "byCategoryCount": { "workflow": 10, "validation": 8, ... },
    "byPriorityCount": { "critical": 15, "important": 8, ... }
  }
}

## Success Criteria
1. ✅ All normalized ACs published to Jira
2. ✅ Table format is correct with all 6 columns
3. ✅ All ACs are in Given-When-Then format
4. ✅ Source URLs are valid
5. ✅ Timestamps are in ISO 8601 format
6. ✅ Verified checkboxes are set correctly`;

