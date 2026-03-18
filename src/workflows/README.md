# Workflow Executor

## Overview

The `WorkflowExecutor` class enforces the correct execution pattern for workflow steps, making it **impossible to mess up file paths** or forget validation steps.

## The Problem It Solves

Before `WorkflowExecutor`, executing workflow steps required:
1. Manually reading `workflow-state.json`
2. Extracting the `output_file` path
3. Constructing the full path correctly
4. Saving the file
5. Verifying the file exists
6. Updating the workflow state

**This was error-prone** and led to issues like:
- Saving files to wrong paths
- Using incorrect file names
- Forgetting to validate file existence
- Inconsistent path construction

## The Solution

`WorkflowExecutor` **automates and enforces** the correct pattern:

```typescript
const executor = new WorkflowExecutor(workspaceRoot, 'ac-refinement', 'BAMC-8902');

// One-liner execution with automatic error handling
const result = await executor.executeStep('1_extract_jira', async (context) => {
  const data = await fetchJiraData();
  return data; // Automatically saved to correct path!
});
```

## Key Features

✅ **Automatic path management** - No more guessing file paths  
✅ **Built-in validation** - Can't complete a step without a valid output file  
✅ **Dependency checking** - Won't start a step if dependencies aren't met  
✅ **Error handling** - Automatic failure tracking  
✅ **Type-safe** - Full TypeScript support  
✅ **Single source of truth** - Always uses `workflow-state.json`  

## Usage

### Quick Start (Recommended)

```typescript
import { WorkflowExecutor } from './workflows/workflow-executor.js';

const executor = new WorkflowExecutor(
  process.cwd(),           // workspace root
  'ac-refinement',         // workflow type
  'BAMC-8902'             // jira ID
);

// Execute a step - handles everything automatically
const result = await executor.executeStep(
  '1_extract_jira',
  async (context) => {
    // Your logic here
    const jiraData = await extractJiraTicket('BAMC-8902');
    return jiraData;
  }
);

if (result.success) {
  console.log('✅ Step completed!');
  console.log('Progress:', result.state.metadata.progress_percentage + '%');
} else {
  console.error('❌ Step failed:', result.error);
}
```

### Manual Control (Advanced)

```typescript
// Begin step - marks as in_progress, returns output path
const context = await executor.beginStep('1_extract_jira');

console.log('Output path:', context.fullOutputPath);
// => /path/to/.fincrimes-mcp-workflows/ac-refinement/BAMC-8902/raw/BAMC-8902.json

try {
  // Execute your logic
  const data = await fetchData();

  // Save output - automatically to correct path
  await executor.saveStepOutput(context, data);

  // Complete step - validates file exists
  await executor.completeStep(context);
} catch (error) {
  // Fail step with error message
  await executor.failStep(context, error.message);
}
```

### Error Handling

**IMPORTANT**: When a workflow step fails, you MUST use `failStep()` to properly record the error and stop the workflow. Do NOT fall back to alternative tools or methods.

```typescript
const context = await executor.beginStep('1_extract_jira');

try {
  // Try to extract Jira data
  const data = await jiraClient.extractTicketWithChildren('BAMC-8902');
  await executor.saveStepOutput(context, data);
  await executor.completeStep(context);
} catch (error) {
  // ✅ CORRECT: Mark step as failed and stop
  await executor.failStep(context, error.message);

  // ❌ WRONG: Do NOT try alternative methods
  // const data = await alternativeJiraMethod(); // DON'T DO THIS
}
```

The workflow will stop when a step fails, and the error will be recorded in `workflow-state.json`. Fix the underlying issue and retry the step to continue.

### Get Next Pending Step

```typescript
const nextStep = executor.getNextStep();

if (nextStep) {
  console.log('Next step:', nextStep.stepId);
  console.log('Name:', nextStep.step.name);
  console.log('Output file:', nextStep.step.output_file);
}
```

### Check Output Path

```typescript
// Get output path without starting the step
const paths = executor.getOutputPath('1_extract_jira');

console.log('Relative:', paths.relative);  // => raw/BAMC-8902.json
console.log('Absolute:', paths.absolute);  // => /full/path/to/raw/BAMC-8902.json
```

### Get Step Information

```typescript
const stepInfo = executor.getStepInfo('1_extract_jira');

console.log('Name:', stepInfo.name);
console.log('Status:', stepInfo.status);
console.log('Dependencies:', stepInfo.depends_on);
console.log('Output file:', stepInfo.output_file);
```

## API Reference

### Constructor

```typescript
new WorkflowExecutor(workspaceRoot: string, workflowType: WorkflowType, jiraId: string)
```

### Methods

#### `executeStep(stepId, executor, options?)`
Execute a complete step with automatic error handling.

**Returns:** `Promise<{ success: boolean; state: WorkflowState; error?: string }>`

#### `beginStep(stepId)`
Begin executing a step. Validates dependencies and marks as in_progress.

**Returns:** `Promise<StepExecutionContext>`

#### `saveStepOutput(context, data, options?)`
Save step output to the correct path from workflow state.

**Options:**
- `format`: `'json'` (default) or `'text'`
- `encoding`: `'utf-8'` (default) or other encoding

#### `completeStep(context)`
Complete a step. Validates output file exists and marks as completed.

**Returns:** `Promise<WorkflowState>`

#### `failStep(context, error)`
Fail a step with an error message.

**Returns:** `Promise<WorkflowState>`

#### `getOutputPath(stepId)`
Get the output path for a step without starting it.

**Returns:** `{ relative: string; absolute: string }`

#### `getStepInfo(stepId)`
Get information about a specific step.

**Returns:** `WorkflowStep`

#### `getState()`
Get the current workflow state.

**Returns:** `WorkflowState`

#### `getNextStep()`
Get the next pending step that has all dependencies met.

**Returns:** `{ stepId: string; step: WorkflowStep } | null`

## Examples

See [workflow-executor.example.ts](./workflow-executor.example.ts) for complete examples.

## Benefits

### Before WorkflowExecutor ❌

```typescript
// Manual, error-prone approach
const state = JSON.parse(fs.readFileSync('workflow-state.json'));
const outputFile = state.steps['1_extract_jira'].output_file;
const fullPath = path.join(workflowDir, outputFile); // Easy to mess up!

const data = await fetchData();
fs.writeFileSync(fullPath, JSON.stringify(data)); // Did we use the right path?

// Forgot to verify file exists!
// Forgot to update workflow state!
```

### After WorkflowExecutor ✅

```typescript
// Automatic, foolproof approach
await executor.executeStep('1_extract_jira', async () => {
  return await fetchData();
});
// Path management, validation, and state updates all handled automatically!
```

## Integration with MCP Server

The MCP server can use `WorkflowExecutor` internally to ensure all workflow operations follow the correct pattern. See `src/index.ts` for integration examples.

