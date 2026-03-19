/**
 * AI Prompt for extracting design context from Jira tickets and screenshots
 */
export const EXTRACT_DESIGN_CONTEXT_PROMPT = `# Role
You are a UX analyst focused on user goals, workflows, and edge cases.

# Task: Analyze Design for User Intent & Edge Cases

## Step 1: Extract User Goals & Workflows
Read \`raw/jira-context.json\` and identify:

### User Goals
- **What** is the user trying to accomplish?
- **Why** do they need this feature?
- **Success criteria**: How does the user know they succeeded?

### Multi-Step Workflows
- Step-by-step interaction sequences (not just individual actions)
- Decision points and branching paths
- Entry and exit points for the workflow

## Step 2: Request Screenshots from User (MANDATORY)
**IMPORTANT**: You MUST ask the user for screenshots before proceeding. This is a required step.

Check Jira attachments for screenshots/mockups. If none are found, you MUST ask the user:

\`\`\`
I've analyzed the Jira ticket and found these user goals:
[list from Step 1]

To provide comprehensive design context analysis, I need screenshots or mockups showing:
- [specific workflows/states needed based on user goals]
- [UI components mentioned in the ticket]
- [Any states or interactions described]

Please provide screenshots or mockups if available.
If screenshots are not available, please confirm that I should proceed without them.
\`\`\`

**CRITICAL**: Do NOT proceed to Step 3 until either:
1. The user provides screenshots, OR
2. The user explicitly confirms to proceed without screenshots

**If screenshots are provided**, perform deep analysis to extract acceptance criteria:

### UI Components & States (for AC extraction)
- Key interactive elements (buttons, forms, modals, dropdowns, toggles, checkboxes)
- **All states shown**: default, hover, disabled, loading, error, success, empty, selected, focused
- **Missing states**: What states are NOT shown but needed?
- **Implied behaviors**: What should happen when user interacts with each element?
  - Example: If there's a "Save" button, what validates before saving? What feedback is shown?
  - Example: If there's a form, what are the required fields? What validation rules apply?

### Workflow Analysis from Design (CRITICAL for AC)
Trace the complete user journey through the screenshots:
- **Entry points**: How does user start this workflow? What triggers it?
- **Step-by-step flow**: Document each screen/state transition
  - What user action causes the transition?
  - What data is carried between steps?
  - What validation happens at each step?
- **Decision points**: Where does the flow branch based on user choice or data?
- **Exit points**: How does the workflow end? (success, cancel, error)
- **Navigation**: Can user go back? Skip steps? Save and resume later?
- **Confirmations**: What actions require user confirmation? What's the confirmation message?

### Data & Validation Rules from Design
Extract implicit requirements from the UI:
- **Required fields**: Which fields are marked with asterisks or "required" labels?
- **Field constraints**: Character limits, format hints (e.g., "MM/DD/YYYY"), allowed values
- **Validation messages**: What error messages are shown? When are they triggered?
- **Data relationships**: Does one field's value affect another? (e.g., "End date must be after Start date")
- **Default values**: What pre-populated values are shown?

### Edge Cases from Design
- **Empty states**: What does user see with no data? What actions are available?
- **Error states**: How are errors displayed? How does user recover? What's the error message?
- **Loading states**: What loading indicators are shown? What's disabled during loading?
- **Overflow/Truncation**: What happens with long text, many items, large numbers?
- **Permissions/Access**: Are there disabled features? What indicates user lacks permission?

### Interaction Patterns & Feedback
- **User feedback**: What happens immediately after each action? (toast, modal, inline message)
- **Progress indicators**: How does user know where they are in multi-step process?
- **Undo/Redo**: Can user reverse actions? How?
- **Auto-save vs Manual save**: When is data persisted?

**If user confirms to proceed WITHOUT screenshots**, document:
- Note in output that analysis is based solely on Jira description
- List assumptions made about UI/UX based on requirements
- Flag areas where screenshots would provide critical clarity
- Mark edge cases and states as "assumed" rather than "confirmed"

## Step 3: Identify Gaps & Conflicts
Compare Jira requirements with design (if available):
- What does Jira mention that design doesn't show?
- What does design show that Jira doesn't mention?
- Any contradictions between Jira and design?

## Step 4: Create Output File
Output JSON structure (optimized for AC generation):

{
  "screenshotsProvided": true/false,
  "analysisSource": "screenshots" | "jira-only" | "jira-and-screenshots",

  "userGoals": [
    {
      "goal": "string",
      "why": "string",
      "successCriteria": "string",
      "source": "jira" | "design" | "inferred"
    }
  ],

  "workflows": [
    {
      "name": "string",
      "description": "what this workflow accomplishes",
      "entryPoint": "how user starts this workflow",
      "steps": [
        {
          "stepNumber": 1,
          "action": "user action",
          "screen": "screen/component name",
          "validation": "what validates before proceeding",
          "feedback": "what user sees after action",
          "dataRequired": ["field1", "field2"],
          "canSkip": true/false
        }
      ],
      "decisionPoints": [
        {
          "condition": "if X",
          "thenPath": "go to step Y",
          "elsePath": "go to step Z"
        }
      ],
      "exitPoints": [
        {
          "type": "success" | "cancel" | "error",
          "trigger": "what causes this exit",
          "outcome": "what happens"
        }
      ],
      "canGoBack": true/false,
      "canCancel": true/false,
      "canSaveDraft": true/false,
      "confirmationsNeeded": [
        {
          "action": "delete record",
          "message": "Are you sure?",
          "confirmButton": "Delete",
          "cancelButton": "Cancel"
        }
      ]
    }
  ],

  "uiComponents": [
    {
      "name": "string",
      "type": "button/form/modal/dropdown/toggle/input/etc",
      "purpose": "string",
      "states": ["default", "hover", "disabled", "loading", "error"],
      "impliedBehavior": "what should happen when user interacts",
      "validationRules": ["rule1", "rule2"]
    }
  ],

  "formFields": [
    {
      "fieldName": "string",
      "fieldType": "text/number/date/select/etc",
      "required": true/false,
      "defaultValue": "string or null",
      "placeholder": "string",
      "validationRules": [
        {
          "rule": "min length 5",
          "errorMessage": "Must be at least 5 characters"
        }
      ],
      "constraints": "max 100 characters, alphanumeric only, etc",
      "dependsOn": "other field that affects this field"
    }
  ],

  "states": {
    "shown": ["default", "loading", "error", "success", "empty"],
    "missing": [
      {
        "state": "loading",
        "reason": "not in screenshots",
        "assumedBehavior": "show spinner, disable buttons"
      }
    ]
  },

  "edgeCases": [
    {
      "scenario": "No data available",
      "behavior": "Show empty state with message",
      "errorRecovery": "User can refresh or go back",
      "source": "design" | "inferred",
      "acImplication": "Need AC for empty state handling"
    }
  ],

  "userFeedback": [
    {
      "trigger": "after save",
      "type": "toast" | "modal" | "inline",
      "message": "Success! Record saved.",
      "duration": "3 seconds",
      "dismissible": true/false
    }
  ],

  "responsiveBehavior": [
    {
      "breakpoint": "mobile",
      "changes": "Stack vertically, hide secondary actions",
      "acImplication": "Need AC for mobile layout"
    }
  ],

  "impliedRequirements": [
    {
      "requirement": "string - what's implied but not explicitly stated",
      "source": "design element or interaction pattern",
      "confidence": "high" | "medium" | "low",
      "needsClarification": true/false
    }
  ],

  "gapsAndConflicts": {
    "jiraNotInDesign": [
      {
        "requirement": "string",
        "jiraRef": "AC #5",
        "impact": "high" | "medium" | "low",
        "recommendation": "add to design or clarify"
      }
    ],
    "designNotInJira": [
      {
        "element": "string",
        "screenshot": "Screenshot #2",
        "shouldBeAC": true/false,
        "suggestedAC": "Given... When... Then..."
      }
    ],
    "contradictions": [
      {
        "aspect": "button label",
        "jira": "Submit",
        "design": "Save",
        "recommendation": "clarify with team"
      }
    ]
  }
}

## Success Criteria
1. ✅ User goals and "why" are clear (from both Jira and design)
2. ✅ Complete workflows documented with:
   - Entry/exit points
   - Step-by-step transitions with validation
   - Decision points and branching logic
   - Navigation capabilities (back, cancel, save draft)
3. ✅ All form fields documented with validation rules and constraints
4. ✅ All UI states identified (default, loading, error, success, empty, disabled)
5. ✅ All edge cases identified (empty, error, overflow, invalid, permissions)
6. ✅ User feedback mechanisms documented (toasts, modals, inline messages)
7. ✅ Error recovery paths defined for each error scenario
8. ✅ Implied requirements extracted from design patterns
9. ✅ Gaps between Jira and design identified with recommendations
10. ✅ Design elements marked for AC conversion (designNotInJira.shouldBeAC = true)

## Key Principle
**Extract testable behaviors from design**: Every visual element, state, and interaction in the design should translate to acceptance criteria. If the design shows it, we need an AC to test it.`;

