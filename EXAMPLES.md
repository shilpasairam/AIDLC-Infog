# Usage Examples

## Example Scenarios

### 1. Extract a Complete Epic with All Subtasks

**Prompt to Augment:**
```
Extract all information from ticket PROJ-123 and its children
```

**What it does:**
- Fetches the main epic PROJ-123
- Recursively fetches all subtasks
- Fetches all sub-subtasks (if any)
- Includes linked issues
- Returns formatted hierarchy

**Sample Output:**
```
[PROJ-123] Implement User Authentication System
  Status: In Progress
  Type: Epic
  Priority: High
  Assignee: John Doe
  Description: Complete overhaul of the authentication system...
  Linked Issues:
    - [PROJ-100] Security Audit (blocks)
  Subtasks:
    [PROJ-124] Design Authentication Flow
      Status: Done
      Type: Task
      Assignee: Jane Smith
      Subtasks:
        [PROJ-125] Create Wireframes
          Status: Done
          Type: Sub-task
          Assignee: Bob Wilson
        [PROJ-126] Review with Security Team
          Status: Done
          Type: Sub-task
          Assignee: Alice Brown
    [PROJ-127] Implement OAuth Integration
      Status: In Progress
      Type: Task
      Assignee: John Doe
```

### 2. Get JSON Data for Processing

**Prompt to Augment:**
```
Extract ticket PROJ-456 in JSON format
```

**What it does:**
- Returns structured JSON data
- Useful for further processing or analysis
- Includes all nested children

**Sample Output:**
```json
{
  "key": "PROJ-456",
  "id": "10456",
  "summary": "Fix Login Bug",
  "description": "Users cannot login with special characters in password",
  "status": "In Progress",
  "priority": "Critical",
  "assignee": "Jane Smith",
  "reporter": "Customer Support",
  "created": "2024-01-15T10:30:00.000Z",
  "updated": "2024-01-16T14:22:00.000Z",
  "issueType": "Bug",
  "parent": {
    "key": "PROJ-123",
    "summary": "Implement User Authentication System"
  },
  "children": [],
  "linkedIssues": [
    {
      "key": "PROJ-455",
      "summary": "Password Validation Rules",
      "status": "Done",
      "linkType": "relates to"
    }
  ],
  "depth": 0
}
```

### 3. Quick Ticket Lookup (No Children)

**Prompt to Augment:**
```
Get basic info for ticket PROJ-789
```

**What it does:**
- Fetches only the specified ticket
- Does not recursively fetch children
- Faster for quick lookups

### 4. Analyze Sprint Progress

**Prompt to Augment:**
```
Extract ticket SPRINT-42 and show me all the subtasks and their status
```

**What it does:**
- Gets the sprint ticket
- Shows all tasks in the sprint
- Displays current status of each task

### 5. Review Story with All Tasks

**Prompt to Augment:**
```
I need to review story PROJ-999. Extract all information including linked issues.
```

**What it does:**
- Fetches the user story
- Gets all implementation tasks
- Shows related/blocked issues
- Provides complete context for review

## Common Use Cases

### Planning & Estimation

**Scenario:** You need to estimate work for an epic

**Prompt:**
```
Extract epic PROJ-200 with all subtasks so I can review the scope
```

**Benefit:** See the complete breakdown of work to provide accurate estimates

### Status Updates

**Scenario:** Preparing a status report for stakeholders

**Prompt:**
```
Extract ticket PROJ-300 and show me the progress of all subtasks
```

**Benefit:** Get a complete view of what's done, in progress, and pending

### Bug Triage

**Scenario:** Understanding the full context of a bug report

**Prompt:**
```
Extract bug PROJ-500 including all linked issues
```

**Benefit:** See related bugs, blockers, and dependencies

### Code Review Preparation

**Scenario:** Reviewing a PR and need context

**Prompt:**
```
Get all details for ticket PROJ-600 that this PR addresses
```

**Benefit:** Understand the full scope of changes needed

### Sprint Planning

**Scenario:** Planning next sprint's work

**Prompt:**
```
Extract all subtasks from epic PROJ-700 to see what's ready for sprint
```

**Benefit:** See granular tasks that can be assigned to team members

## Advanced Examples

### Combining with Other Tools

**Prompt to Augment:**
```
Extract ticket PROJ-800 in JSON format, then create a summary document
```

**What Augment can do:**
1. Extract the ticket data
2. Parse the JSON
3. Create a formatted summary
4. Save it to a file

### Analyzing Dependencies

**Prompt to Augment:**
```
Extract PROJ-900 and help me identify all blocking issues
```

**What Augment can do:**
1. Extract the ticket hierarchy
2. Identify linked issues marked as "blocks"
3. Provide a dependency analysis

### Migration Planning

**Prompt to Augment:**
```
Extract all subtasks from PROJ-1000 and create a migration checklist
```

**What Augment can do:**
1. Get all subtasks
2. Convert to a checklist format
3. Organize by priority or dependency

## Tips for Best Results

1. **Be Specific:** Include the exact ticket key (e.g., PROJ-123)
2. **Specify Format:** Mention if you want JSON or text output
3. **State Your Goal:** Tell Augment what you're trying to accomplish
4. **Ask Follow-ups:** Augment can analyze the extracted data further

## Error Scenarios

### Ticket Not Found
```
Extract ticket INVALID-999
```
**Result:** Error message indicating the ticket doesn't exist

### Circular Reference
```
Extract ticket PROJ-LOOP
```
**Result:** Error message about circular reference detected (safety feature)

### Max Depth Exceeded
```
Extract ticket PROJ-DEEP
```
**Result:** Error if hierarchy exceeds MAX_RECURSION_DEPTH (configurable)

