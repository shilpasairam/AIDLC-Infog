/**
 * Example usage of WorkflowExecutor
 *
 * This file demonstrates how to use the WorkflowExecutor class to execute
 * workflow steps with automatic path management and validation.
 */

import { WorkflowExecutor } from '@/workflows/workflow-executor.js';

// Example 1: Manual step execution with full control
async function example1_ManualExecution() {
  const executor = new WorkflowExecutor(
    process.cwd(),
    'ac-refinement',
    'BAMC-8902'
  );

  // Begin the step - automatically marks as in_progress and returns output path
  const context = await executor.beginStep('1_extract_jira');
  
  console.log('Step started:', context.stepId);
  console.log('Output will be saved to:', context.fullOutputPath);
  console.log('Relative path:', context.outputPath);

  try {
    // Execute your logic here
    const jiraData = await fetchJiraData('BAMC-8902');

    // Save output - automatically saves to the correct path from workflow state
    await executor.saveStepOutput(context, jiraData);

    // Complete step - validates file exists and marks as completed
    const state = await executor.completeStep(context);
    
    console.log('Step completed!');
    console.log('Progress:', state.metadata.progress_percentage + '%');
  } catch (error: any) {
    // Fail the step with error message
    await executor.failStep(context, error.message);
    console.error('Step failed:', error.message);
  }
}

// Example 2: Automatic execution with error handling
async function example2_AutomaticExecution() {
  const executor = new WorkflowExecutor(
    process.cwd(),
    'ac-refinement',
    'BAMC-8902'
  );

  // Execute step with automatic error handling
  const result = await executor.executeStep(
    '1_extract_jira',
    async (context) => {
      // Your logic here - just return the data to save
      console.log('Executing step:', context.stepId);
      console.log('Will save to:', context.fullOutputPath);
      
      const jiraData = await fetchJiraData('BAMC-8902');
      return jiraData;
    }
  );

  if (result.success) {
    console.log('Step completed successfully!');
    console.log('Progress:', result.state.metadata.progress_percentage + '%');
  } else {
    console.error('Step failed:', result.error);
  }
}

// Example 3: Get next step and execute it
async function example3_ExecuteNextStep() {
  const executor = new WorkflowExecutor(
    process.cwd(),
    'ac-refinement',
    'BAMC-8902'
  );

  // Get the next pending step
  const nextStep = executor.getNextStep();
  
  if (!nextStep) {
    console.log('No pending steps found!');
    return;
  }

  console.log('Next step:', nextStep.stepId, '-', nextStep.step.name);

  // Execute it
  const result = await executor.executeStep(
    nextStep.stepId,
    async (context) => {
      // Execute based on step type
      if (nextStep.stepId === '1_extract_jira') {
        return await fetchJiraData(executor.getState().jira_id);
      } else if (nextStep.stepId === '2_extract_acceptance_criteria') {
        return await extractAcceptanceCriteria(context);
      }
      // ... handle other steps
    }
  );

  console.log('Result:', result.success ? 'Success' : 'Failed');
}

// Example 4: Check output path before executing
async function example4_CheckOutputPath() {
  const executor = new WorkflowExecutor(
    process.cwd(),
    'ac-refinement',
    'BAMC-8902'
  );

  // Get output path without starting the step
  const paths = executor.getOutputPath('1_extract_jira');
  
  console.log('Relative path:', paths.relative);
  console.log('Absolute path:', paths.absolute);
  
  // Get step info
  const stepInfo = executor.getStepInfo('1_extract_jira');
  console.log('Step name:', stepInfo.name);
  console.log('Step status:', stepInfo.status);
  console.log('Dependencies:', stepInfo.depends_on || 'None');
}

// Example 5: Save text instead of JSON
async function example5_SaveTextOutput() {
  const executor = new WorkflowExecutor(
    process.cwd(),
    'ac-refinement',
    'BAMC-8902'
  );

  const result = await executor.executeStep(
    '1_extract_jira',
    async (context) => {
      // Return text data
      return 'This is text output instead of JSON';
    },
    { format: 'text' } // Specify text format
  );

  console.log('Result:', result.success);
}

// Mock functions for examples
async function fetchJiraData(jiraId: string): Promise<any> {
  // Simulate API call
  return {
    key: jiraId,
    summary: 'Example ticket',
    description: 'Example description',
  };
}

async function extractAcceptanceCriteria(context: any): Promise<any> {
  // Simulate extraction
  return {
    criteria: ['AC 1', 'AC 2', 'AC 3'],
  };
}

// Export examples
export {
  example1_ManualExecution,
  example2_AutomaticExecution,
  example3_ExecuteNextStep,
  example4_CheckOutputPath,
  example5_SaveTextOutput,
};

