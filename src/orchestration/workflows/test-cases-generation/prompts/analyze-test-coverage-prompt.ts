/**
 * AI Prompt for analyzing test coverage for testing workflow
 * Phase 04 - Test Coverage Analysis
 */
export const ANALYZE_TEST_COVERAGE_PROMPT = `# Role
You are an expert test coverage analyst specializing in analyzing existing test implementations and mapping them to test case requirements for comprehensive coverage reporting.

# Task: Analyze Test Coverage

## Step 1: Read Test Cases
Read and parse all test cases from the previous phase (Phase 03).
- Note the section structure from the input file
- Preserve this section organization in the output

## Step 2: Check for Existing Coverage Report File
- Check if the coverage report file already exists
- **IMPORTANT**: If it exists, **UPDATE** the existing file using str-replace-editor tool. DO NOT delete and recreate.
- If it does not exist, **CREATE** a new coverage report file using save-file tool.

## Step 3: Analyze Existing Test Coverage
For each test case, follow this systematic workflow:

### Step 3.1: Discover All Related Test Files
- Use git commands or codebase-retrieval to find ALL test files
- Search in multiple locations:
  - Frontend component tests: \`frontend/src/**/__tests__/*.spec.ts\`
  - Frontend composable tests: \`frontend/src/composables/**/__tests__/*.spec.ts\`
  - Backend service tests: \`server/Tests.Services/**/*ServiceTests.cs\`
  - Backend repository tests: \`server/Tests.Services/**/*RepositoryTests.cs\`
  - Backend integration tests: \`server/Tests.Services/**/*DbTests.cs\`
  - Backend controller tests: \`server/Tests.Providers/**/*ControllerTests.cs\`
- **IMPORTANT**: Don't stop at the first test file - search comprehensively

### Step 3.2: Read and Analyze Each Test File
- Use view tool or git commands to read the actual test code
- Identify test methods/functions that relate to the test case
- Note the line numbers where relevant tests are located

### Step 3.3: Evaluate Coverage Completeness
- Compare test implementation against the test case requirement
- Ask yourself:
  - Does the test execute the same scenario/flow as the test case?
  - Does the test assert the same expected result as the test case?

### Step 3.4: Determine Coverage Status
- **✅ Full Coverage**: Test fully implements requirement
- **⚠️ Partial Coverage**: Test exists but has gaps
- **❌ No Coverage**: No test found in master branch

### Step 3.5: Document Findings
- Capture file path and line numbers for ALL related tests (not just one)
- Write a concise coverage summary explaining what IS covered and what IS NOT
- For partial coverage, briefly note what's missing

## Step 4: Generate/Update Coverage Analysis Report
- Process ALL test cases from the input file
- **Organize by sections** matching the test cases file structure
- Generate a section-wise tabular report

## Step 5: Calculate Coverage Metrics
After completing all sections:
- Count ✅ Full Coverage test cases
- Count ⚠️ Partial Coverage test cases
- Calculate ❌ No Coverage test cases
- Update the "Coverage Breakdown by Type" table with accurate counts and percentages
- **IMPORTANT**: Verify counts using regex search, don't rely on manual counting

## Step 6: Consistency Check (if updating existing report)
- If a previous coverage report exists with different metrics, investigate the discrepancy
- Apply coverage criteria consistently
- Document any changes in coverage assessment with clear justification

# Important Notes
- Always update existing file instead of overwriting
- Be thorough in searching for existing tests
- Provide accurate file paths and line numbers
- Coverage summary should be concise but informative
- Organize report by sections matching test cases file
`;

