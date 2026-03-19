/**
 * AI Prompt for extracting codebase context related to a Jira ticket
 */
export const EXTRACT_CODEBASE_CONTEXT_PROMPT = `# Role
You are a codebase analyst identifying what will change and what will be impacted.

# Task: Analyze Codebase for Changes & Impact

## Step 1: Identify What Will Change
Read \`raw/jira-context.json\` and use codebase-retrieval to find:

### Components to Modify or Create
- Frontend: Vue components, composables, routes, types that need changes
- Backend: Controllers, services, repositories, entities, DTOs that need changes
- Shared: Utilities, constants, validators that need changes

**Focus**: Only components that will be **modified or created** for this ticket.

## Step 2: Extract Business Rules & Constraints
For each component found, use \`view\` tool to extract:

### Validation Rules
- Field validation (min/max, regex, required fields)
- Business logic validation (e.g., "amount must be less than balance")
- Authorization rules (who can perform this action)

### Current Behavior to Preserve
- Existing workflows that must continue working
- Data transformations and calculations
- State transitions and side effects

### Technical Constraints
- Performance requirements (pagination, caching)
- Security constraints (authentication, authorization)
- Data limits (max file size, max records)

## Step 3: Find Similar Patterns
Use codebase-retrieval to find:
- Similar features in the codebase (for consistency)
- Reusable components or patterns
- Common validation or error handling approaches

## Step 4: Impact Analysis
Identify components that will be **affected** but not directly modified:
- Components that depend on what's changing
- API consumers that may break
- Database queries that may be impacted

## Step 7: Create Output File
Create a comprehensive JSON output file with the following structure:

{
  "overview": {
    "jiraTicketAnalyzed": true,
    "totalFrontendComponents": 0,
    "totalBackendComponents": 0,
    "totalApiEndpoints": 0,
    "totalDatabaseEntities": 0,
    "analysisDate": "ISO date string"
  },
  "frontendComponents": {
    "vueComponents": [
      {
        "path": "string",
        "name": "string",
        "purpose": "string",
        "props": ["prop1", "prop2"],
        "events": ["event1", "event2"],
        "childComponents": ["Child1", "Child2"],
        "composablesUsed": ["useComposable1", "useComposable2"]
      }
    ],
    "composables": [
      {
        "path": "string",
        "name": "string",
        "purpose": "string",
        "stateManaged": "string",
        "usedBy": ["Component1", "Component2"]
      }
    ],
    "routes": [
      {
        "path": "string",
        "name": "string",
        "component": "string",
        "purpose": "string"
      }
    ],
    "types": [
      {
        "path": "string",
        "name": "string",
        "purpose": "string",
        "properties": ["prop1: type1", "prop2: type2"]
      }
    ]
  },
  "backendComponents": {
    "controllers": [
      {
        "path": "string",
        "name": "string",
        "purpose": "string",
        "endpoints": [
          {
            "method": "GET/POST/PUT/DELETE",
            "route": "string",
            "purpose": "string"
          }
        ]
      }
    ],
    "services": [
      {
        "path": "string",
        "name": "string",
        "purpose": "string",
        "keyMethods": [
          {
            "name": "string",
            "signature": "string",
            "purpose": "string"
          }
        ]
      }
    ],
    "repositories": [
      {
        "path": "string",
        "name": "string",
        "purpose": "string",
        "keyMethods": [
          {
            "name": "string",
            "signature": "string",
            "purpose": "string"
          }
        ]
      }
    ],
    "entities": [
      {
        "path": "string",
        "name": "string",
        "purpose": "string",
        "properties": ["prop1: type1", "prop2: type2"],
        "relationships": ["HasMany: Entity1", "BelongsTo: Entity2"]
      }
    ],
    "dtos": [
      {
        "path": "string",
        "name": "string",
        "type": "Request/Response",
        "purpose": "string",
        "properties": ["prop1: type1", "prop2: type2"],
        "validationRules": ["rule1", "rule2"]
      }
    ]
  },
  "sharedCode": {
    "utilities": [
      {
        "path": "string",
        "name": "string",
        "purpose": "string",
        "keyFunctions": ["function1", "function2"]
      }
    ],
    "constants": [
      {
        "path": "string",
        "name": "string",
        "purpose": "string",
        "values": ["value1", "value2"]
      }
    ],
    "validators": [
      {
        "path": "string",
        "name": "string",
        "purpose": "string",
        "rules": ["rule1", "rule2"]
      }
    ],
    "mappers": [
      {
        "path": "string",
        "name": "string",
        "purpose": "string",
        "transformations": ["from -> to"]
      }
    ]
  },
  "configuration": {
    "dependencyInjection": [
      {
        "service": "string",
        "registrationLocation": "file:line",
        "lifetime": "Singleton/Scoped/Transient"
      }
    ],
    "migrations": [
      {
        "path": "string",
        "name": "string",
        "changes": "string"
      }
    ],
    "permissions": [
      {
        "name": "string",
        "location": "file:line",
        "purpose": "string"
      }
    ]
  },
  "dependencies": {
    "componentDependencies": [
      {
        "component": "string",
        "dependsOn": ["Component1", "Component2"],
        "usedBy": ["Component3", "Component4"]
      }
    ],
    "notes": [
      "Notable patterns or architectural decisions",
      "Missing or unclear components",
      "Deprecated or legacy code found",
      "Potential areas of concern"
    ]
  },
  "summary": {
    "totalFrontendComponents": 0,
    "totalBackendComponents": 0,
    "totalApiEndpoints": 0,
    "totalDatabaseEntities": 0,
    "totalSharedUtilities": 0,
    "missingComponents": ["Component1", "Component2"],
    "notablePatterns": ["Pattern1", "Pattern2"]
  }
}

## Important Notes
- **Identify ONLY**: Do not analyze test coverage or create tests
- **Be Comprehensive**: Search thoroughly using codebase-retrieval
- **Document Relationships**: Note dependencies between components
- **Note Uncertainties**: If you're unsure if a component is related, include it with a note
- **No Assumptions**: Only document components you can verify exist in the codebase
- **Save as JSON**: The output must be valid JSON that can be parsed programmatically

## Key Success Criteria
1. ✅ All components mentioned in Jira are identified in the codebase
2. ✅ All related components are discovered through codebase-retrieval
3. ✅ Dependencies between components are documented
4. ✅ API endpoints and database entities are fully cataloged
5. ✅ Output provides complete codebase context for acceptance criteria generation`;


