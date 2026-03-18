#!/usr/bin/env node

import { WorkflowInitializer } from '../dist/workflows/workflow-init.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Get jira_id from command line arguments
const jiraId = process.argv[2];

if (!jiraId) {
  console.error('Usage: node scripts/init-workflow.js <JIRA_ID>');
  console.error('Example: node scripts/init-workflow.js BAMC-8902');
  process.exit(1);
}

// Initialize workflow
const workflowInitializer = new WorkflowInitializer();
const workspaceRoot = path.resolve(__dirname, '..');

try {
  console.log(`Initializing AC Refinement Workflow for ${jiraId}...`);
  
  const syncDir = await workflowInitializer.initializeWorkflow({
    jiraId,
    workspaceRoot,
    workflowType: 'ac-refinement',
  });

  console.log('\n✅ Acceptance Criteria Refinement Workflow initialized successfully!\n');
  console.log(`Jira Issue: ${jiraId}`);
  console.log(`Location: ${syncDir}\n`);
  console.log('This workflow will help you:');
  console.log('- Extract and analyze acceptance criteria');
  console.log('- Identify ambiguous or missing ACs');
  console.log('- Generate improvement suggestions');
  console.log('- Validate ACs against code implementation\n');
  console.log('Next steps:');
  console.log(`1. Check the workflow state: ${syncDir}/workflow-state.json`);
  console.log(`2. Review the README: ${syncDir}/README.md`);
  console.log('3. Run step 1: Extract Jira data');
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}

