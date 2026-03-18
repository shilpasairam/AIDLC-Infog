---
type: always
description: Project-specific coding conventions and best practices
---

# Project Conventions

## Import Path Aliases

- **ALWAYS** use `@/` path alias instead of relative imports
- **NEVER** use relative imports like `../../` when importing from src
- Examples:
  - ✅ `import { WorkflowExecutor } from '@/workflows/workflow-executor.js';`
  - ❌ `import { WorkflowExecutor } from '../../workflows/workflow-executor.js';`
  - ✅ `import { getCurrentTimestamp } from '@/utils/date-utils.js';`
  - ❌ `import { getCurrentTimestamp } from '../utils/date-utils.js';`
- **IMPORTANT**: Always include `.js` extension even for TypeScript files (Node16 module resolution requirement)

## Date Handling

- **ALWAYS** use utilities from `@/utils/date-utils.ts`
- **NEVER** use `new Date().toISOString()` directly
- **NEVER** manually construct date strings
- Use `getCurrentTimestamp()` for current time
- Use `createTimestampFromDate()` for date string conversion
- Use `normalizeDate()` when reading dates from external sources (Jira API)

## Schema Validation

- All JSON I/O must be validated with Zod schemas
- Use schemas from `src/workflows/schemas.ts`
- Add contextual error messages: `[${jiraId}] [Step X: Name] Error message`
- Use `flexibleDatetime` schema for date fields to accept both `Z` and `+0000` formats

## Package Management

- Use `npm` commands for dependency management
- Never manually edit `package.json` dependencies
- Always use `npm install` or `npm install -D`

## Testing

- Always run tests before committing changes
- Add tests for new functionality
- Ensure all tests pass before creating PRs
- Use `npm test` to run tests

## Git Workflow

- Always ask before committing or pushing
- Always ask before creating or merging PRs
- Provide clear, descriptive commit messages

