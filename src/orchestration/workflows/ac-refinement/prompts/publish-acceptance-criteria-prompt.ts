/**
 * AI Prompt for publishing acceptance criteria back to Jira in table format
 */
export const PUBLISH_ACCEPTANCE_CRITERIA_PROMPT = `Publish the merged acceptance criteria back to the Jira ticket's Acceptance Criteria field in table format.

The table will have 6 columns:
- # (Index number)
- Acceptance Criteria (Given-When-Then formatted text)
- Source (Full Jira URL where the AC originated)
- Created Date (ISO 8601 formatted date)
- Updated Date (ISO 8601 formatted date)
- Verified (Checkbox - true/false)

This updates the customfield_10118 (Acceptance Criteria) field in Jira.`;

