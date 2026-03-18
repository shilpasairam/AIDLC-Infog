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
  console.log('This workflow consists of 4 steps:');
  console.log(`1. Extract Jira Ticket Data - Pull complete ticket information from ${jiraId} and all children`);
  console.log('2. Extract and Format Acceptance Criteria - Parse ACs and convert to Given-When-Then format');
  console.log('3. Merge with Existing Acceptance Criteria - Intelligently merge new ACs with existing ones (preserving manual edits, index numbers, dates, verification status)');
  console.log('4. Publish Acceptance Criteria to Jira - Update the Jira ticket\'s Acceptance Criteria field with merged results in table format\n');
  console.log('Next steps:');
  console.log(`1. Check the workflow state: ${syncDir}/workflow-state.json`);
  console.log(`2. Review the README: ${syncDir}/README.md`);
  console.log('3. Run step 1: Extract Jira Ticket Data');
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}

