/**
 * AI Prompt for merging newly generated acceptance criteria with existing criteria from Jira
 */
export const MERGE_ACCEPTANCE_CRITERIA_PROMPT = `Fetch current acceptance criteria from Jira and intelligently merge with newly generated criteria.

Merge Strategy:
1. Fetch existing ACs from Jira (customfield_10118)
2. Parse existing table to extract current ACs with their index, dates, and verification status
3. Compare existing ACs with newly generated ACs
4. Preserve existing index numbers, created dates, and verification status for matching criteria
5. Update 'updatedDate' if criteria text changed
6. Add new criteria with next available index numbers and current timestamp
7. Preserve any manual edits or additions made in Jira

Output format: {"mergedCriteria": [{"index": 1, "criteria": "...", "source": "...", "createdDate": "...", "updatedDate": "...", "verified": false, "status": "existing|new|updated"}]}

This ensures that any work done manually in Jira is not overwritten.`;

