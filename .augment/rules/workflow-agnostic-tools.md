---
type: always
description: Workflow tools must be workflow-agnostic and not hardcode workflow types
---

# Workflow-Agnostic Tools

## Rule: Tools Must Be Workflow-Agnostic

All workflow tools in `src/tools/workflows/` MUST be workflow-agnostic and MUST NOT hardcode specific workflow types like `'ac-refinement'`.

## ❌ NEVER Do This

```typescript
// BAD: Hardcoded workflow type string literal
const executor = new WorkflowExecutor(workspaceRoot, 'ac-refinement', jiraId);

// BAD: Hardcoded workflow type in path
const outputPath = path.join(workspaceRoot, '.fincrimes-mcp-workflows', 'ac-refinement', jiraId);

// BAD: Workflow-specific description
description: 'Initialize a new Acceptance Criteria Refinement workflow...'

// BAD: Using magic strings instead of constants
workflowType: 'ac-refinement'
```

## ✅ ALWAYS Do This

```typescript
// GOOD: Use helper function that automatically discovers workflow type
const executor = createWorkflowExecutor(workspaceRoot, jiraId);

// GOOD: Use constants from workflow-constants.ts
import { WORKFLOW_TYPES } from '@/workflows/workflow-constants.js';
workflowType: WORKFLOW_TYPES.AC_REFINEMENT

// GOOD: Read workflow type dynamically
const workflowType = discoverWorkflowType(workspaceRoot, jiraId);
const outputPath = path.join(workspaceRoot, '.fincrimes-mcp-workflows', workflowType, jiraId);

// GOOD: Generic, workflow-agnostic description
description: 'Initialize a new workflow for any Jira issue...'

// GOOD: Require workflow_type parameter explicitly
required: ['jira_id', 'workflow_type']
```

## Rationale

1. **Extensibility**: New workflow types can be added without modifying tool code
2. **Reusability**: Same tools work for all workflow types
3. **Maintainability**: Workflow-specific logic is centralized in workflow definitions
4. **Single Source of Truth**: Workflow type is stored in `workflow-state.json`

## Affected Files

- All files in `src/tools/workflows/` (except `working-directory-provider.ts`)
- Tool descriptions and documentation
- Any code that constructs workflow paths or instantiates `WorkflowExecutor`

## Implementation

When a tool needs to work with a workflow:

1. Read the workflow state using `workflowInitializer.loadWorkflowState(workspaceRoot, jiraId)`
2. Extract the workflow type from `state.workflow_type`
3. Use the workflow type dynamically instead of hardcoding it

## Workflow Type Constants

All workflow type constants are defined in `src/workflows/workflow-constants.ts`:
- `WORKFLOW_TYPES` - Object containing all available workflow types
- `isValidWorkflowType()` - Type guard function
- `getAvailableWorkflowTypes()` - Returns array of all workflow types

When adding a new workflow type:
1. Add it to `WORKFLOW_TYPES` in `workflow-constants.ts`
2. Create corresponding template generator in `src/workflows/templates/`
3. Register it in `template-registry.ts`
4. Update `WorkflowType` union type in `workflow-init.ts` if needed

## Exception

Only `tool-initialize-workflow.ts` may accept a workflow type parameter since it creates new workflows, but it MUST:
- Import constants from `workflow-constants.ts`
- Make `workflow_type` a **required** parameter (no defaults)
- Use `getAvailableWorkflowTypes()` in the schema enum
- Not hardcode workflow-specific descriptions

