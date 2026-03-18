#!/usr/bin/env node

/**
 * Demo script showing how to use WorkflowExecutor
 * 
 * This demonstrates the correct pattern for executing workflow steps
 * with automatic path management and validation.
 */

import { WorkflowExecutor } from '../dist/workflows/workflow-executor.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const workspaceRoot = path.resolve(__dirname, '..');
const jiraId = 'BAMC-8902';

console.log('='.repeat(60));
console.log('WorkflowExecutor Demo');
console.log('='.repeat(60));
console.log();

// Demo 1: Check workflow state
console.log('📋 Demo 1: Check Workflow State');
console.log('-'.repeat(60));

const executor = new WorkflowExecutor(workspaceRoot, 'ac-refinement', jiraId);

try {
  const state = executor.getState();
  console.log('✅ Workflow found:', state.workflow_id);
  console.log('   Jira ID:', state.jira_id);
  console.log('   Progress:', state.metadata.progress_percentage + '%');
  console.log('   Completed:', state.metadata.completed_steps, '/', state.metadata.total_steps);
  console.log();
} catch (error) {
  console.error('❌ Error:', error.message);
  console.log();
}

// Demo 2: Get next pending step
console.log('📋 Demo 2: Get Next Pending Step');
console.log('-'.repeat(60));

try {
  const nextStep = executor.getNextStep();
  
  if (nextStep) {
    console.log('✅ Next step found:', nextStep.stepId);
    console.log('   Name:', nextStep.step.name);
    console.log('   Description:', nextStep.step.description);
    console.log('   Output file:', nextStep.step.output_file);
    console.log('   Status:', nextStep.step.status);
    
    if (nextStep.step.depends_on && nextStep.step.depends_on.length > 0) {
      console.log('   Dependencies:', nextStep.step.depends_on.join(', '));
    } else {
      console.log('   Dependencies: None');
    }
  } else {
    console.log('✅ No pending steps - workflow is complete!');
  }
  console.log();
} catch (error) {
  console.error('❌ Error:', error.message);
  console.log();
}

// Demo 3: Check output paths for all steps
console.log('📋 Demo 3: Check Output Paths');
console.log('-'.repeat(60));

try {
  const state = executor.getState();
  
  for (const [stepId, step] of Object.entries(state.steps)) {
    const paths = executor.getOutputPath(stepId);
    console.log(`Step: ${stepId}`);
    console.log(`  Status: ${step.status}`);
    console.log(`  Relative: ${paths.relative}`);
    console.log(`  Absolute: ${paths.absolute}`);
    console.log();
  }
} catch (error) {
  console.error('❌ Error:', error.message);
  console.log();
}

// Demo 4: Show how to execute a step (without actually executing)
console.log('📋 Demo 4: How to Execute a Step');
console.log('-'.repeat(60));
console.log('Example code:');
console.log();
console.log('```typescript');
console.log('const executor = new WorkflowExecutor(');
console.log('  workspaceRoot,');
console.log('  "ac-refinement",');
console.log('  "BAMC-8902"');
console.log(');');
console.log();
console.log('// Automatic execution with error handling');
console.log('const result = await executor.executeStep(');
console.log('  "1_extract_jira",');
console.log('  async (context) => {');
console.log('    // Your logic here');
console.log('    const data = await extractJiraTicket("BAMC-8902");');
console.log('    return data; // Automatically saved to correct path!');
console.log('  }');
console.log(');');
console.log();
console.log('if (result.success) {');
console.log('  console.log("✅ Step completed!");');
console.log('  console.log("Progress:", result.state.metadata.progress_percentage + "%");');
console.log('} else {');
console.log('  console.error("❌ Step failed:", result.error);');
console.log('}');
console.log('```');
console.log();

// Demo 5: Show the benefits
console.log('📋 Demo 5: Benefits of WorkflowExecutor');
console.log('-'.repeat(60));
console.log('✅ Automatic path management - no more guessing file paths');
console.log('✅ Built-in validation - can\'t complete without valid output');
console.log('✅ Dependency checking - won\'t start if deps aren\'t met');
console.log('✅ Error handling - automatic failure tracking');
console.log('✅ Type-safe - full TypeScript support');
console.log('✅ Single source of truth - always uses workflow-state.json');
console.log();

console.log('='.repeat(60));
console.log('Demo Complete!');
console.log('='.repeat(60));
console.log();
console.log('Next steps:');
console.log('1. Review the WorkflowExecutor class: src/workflows/workflow-executor.ts');
console.log('2. See examples: src/workflows/workflow-executor.example.ts');
console.log('3. Read the README: src/workflows/README.md');
console.log();

