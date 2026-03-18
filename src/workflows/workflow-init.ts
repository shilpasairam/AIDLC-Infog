import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';
import { generateWorkflowState } from '@/workflows/templates/workflow-factory-registry.js';
import { WORKFLOW_STEP_STATUS } from '@/workflows/types/workflow-step-definitions.js';

export type WorkflowType = 'ac-refinement';

export interface WorkflowConfig {
  jiraId: string;
  workspaceRoot: string;
  workflowType?: WorkflowType;
  includeLinked?: boolean;
  autoCommit?: boolean;
}

export class WorkflowInitializer {
  private templateDir: string;

  constructor() {
    // Get the directory of the current module
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = dirname(__filename);
    this.templateDir = path.join(__dirname, 'templates');
  }

  /**
   * Initialize a new workflow
   */
  async initializeWorkflow(config: WorkflowConfig): Promise<string> {
    const {
      jiraId,
      workspaceRoot,
      workflowType = 'ac-refinement'
    } = config;

    const workflowId = `${jiraId.toLowerCase()}-${workflowType}`;
    const timestamp = new Date().toISOString();
    const syncDir = path.join(workspaceRoot, '.fincrimes-mcp-workflows', workflowType, jiraId);

    // Create directory structure
    this.createDirectoryStructure(syncDir, workflowType);

    // Generate workflow state from TypeScript template
    const workflowState = generateWorkflowState(workflowType, {
      jiraId,
      createdAt: timestamp,
      updatedAt: timestamp,
    });

    // Write workflow state to file
    const workflowStatePath = path.join(syncDir, 'workflow-state.json');
    fs.writeFileSync(
      workflowStatePath,
      JSON.stringify(workflowState, null, 2),
      'utf-8'
    );

    // Template replacements for README
    const replacements = {
      '{{WORKFLOW_ID}}': workflowId,
      '{{JIRA_ID}}': jiraId,
      '{{CREATED_AT}}': timestamp,
      '{{UPDATED_AT}}': timestamp
    };

    // Process README template
    this.processTemplate(
      path.join(this.templateDir, 'README.template.md'),
      path.join(syncDir, 'README.md'),
      replacements
    );

    return syncDir;
  }

  /**
   * Create directory structure for workflow
   */
  private createDirectoryStructure(syncDir: string, workflowType: WorkflowType): void {
    const baseDirs = [
      syncDir,
      path.join(syncDir, 'raw'),
      path.join(syncDir, 'analysis'),
      path.join(syncDir, 'generated'),
      path.join(syncDir, 'generated', 'docs'),
      path.join(syncDir, 'generated', 'reports')
    ];

    // Add workflow-specific directories
    const workflowSpecificDirs: Record<WorkflowType, string[]> = {
      'ac-refinement': [
        path.join(syncDir, 'generated', 'ac-improvements')
      ]
    };

    const allDirs = [...baseDirs, ...(workflowSpecificDirs[workflowType] || [])];

    allDirs.forEach(dir => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    });
  }

  /**
   * Process template file with replacements
   */
  private processTemplate(
    templatePath: string,
    outputPath: string,
    replacements: Record<string, string>
  ): void {
    let content = fs.readFileSync(templatePath, 'utf-8');
    
    // Replace all placeholders
    Object.entries(replacements).forEach(([key, value]) => {
      content = content.replace(new RegExp(key, 'g'), value);
    });

    fs.writeFileSync(outputPath, content, 'utf-8');
  }



  /**
   * Load existing workflow state
   */
  loadWorkflowState(workspaceRoot: string, workflowType: WorkflowType, jiraId: string): any {
    const statePath = path.join(workspaceRoot, '.fincrimes-mcp-workflows', workflowType, jiraId, 'workflow-state.json');
    if (fs.existsSync(statePath)) {
      return JSON.parse(fs.readFileSync(statePath, 'utf-8'));
    }
    return null;
  }

  /**
   * Update workflow state
   */
  updateWorkflowState(
    workspaceRoot: string,
    workflowType: WorkflowType,
    jiraId: string,
    stepId: string,
    updates: Partial<{ status: string; completed_at: string; error?: string }>
  ): void {
    const statePath = path.join(workspaceRoot, '.fincrimes-mcp-workflows', workflowType, jiraId, 'workflow-state.json');
    const state = JSON.parse(fs.readFileSync(statePath, 'utf-8'));

    const step = state.steps.find((s: any) => s.id === stepId);
    if (step) {
      Object.assign(step, updates);

      // When resetting to pending, remove completed_at and error fields
      if (updates.status === WORKFLOW_STEP_STATUS.PENDING) {
        delete step.completed_at;
        delete step.error;
      }

      state.updated_at = new Date().toISOString();

      // Update metadata
      state.metadata.completed_steps = state.steps.filter((s: any) => s.status === WORKFLOW_STEP_STATUS.COMPLETED).length;
      state.metadata.pending_steps = state.steps.filter((s: any) => s.status === WORKFLOW_STEP_STATUS.PENDING).length;
      state.metadata.progress_percentage = Math.round(
        (state.metadata.completed_steps / state.metadata.total_steps) * 100
      );

      fs.writeFileSync(statePath, JSON.stringify(state, null, 2));
    }
  }
}

