# Contributing to FinCrimes MCP Workflows

Thank you for your interest in contributing to FinCrimes MCP Workflows! This document provides guidelines and instructions for contributing to the project.

## Getting Started

### Prerequisites

- Node.js 22+ installed
- Git installed
- Familiarity with TypeScript and Model Context Protocol (MCP)
- A Jira account for testing

### Development Setup

1. Fork the repository
2. Clone your fork:
```bash
git clone https://github.com/your-username/fincrimes-mcp-workflows.git
cd fincrimes-mcp-workflows
```

3. Install dependencies:
```bash
npm ci
```

4. Set up your `.env` file (see `.env.example`)

5. Build the project:
```bash
npm run build
```

6. Run tests:
```bash
npm test
```

## Development Workflow

### Branch Naming

Use descriptive branch names following this pattern:
- `feature/description` - For new features
- `fix/description` - For bug fixes
- `docs/description` - For documentation updates
- `refactor/description` - For code refactoring

### Making Changes

1. Create a new branch from `main`:
```bash
git checkout -b feature/your-feature-name
```

2. Make your changes following the [Code Style Guidelines](#code-style-guidelines)

3. Test your changes:
```bash
npm run build
npm test
```

4. Commit your changes with clear, descriptive messages:
```bash
git commit -m "feat: add new workflow step validation"
```

### Commit Message Format

Follow conventional commits format:
- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation changes
- `refactor:` - Code refactoring
- `test:` - Adding or updating tests
- `chore:` - Maintenance tasks

Example:
```
feat: add support for custom Jira fields
fix: resolve circular reference detection issue
docs: update workflow creation guide
```

## Code Style Guidelines

### TypeScript

- Use TypeScript strict mode
- Provide explicit types for function parameters and return values
- Use interfaces for object shapes
- Avoid `any` type unless absolutely necessary

### File Organization

- Place new tools in `src/tools/` with appropriate subdirectories
- Place workflow definitions in `src/workflows/`
- Keep client integrations in `src/clients/`
- Update type definitions in corresponding `types.ts` files

### Naming Conventions

- Use `camelCase` for variables and functions
- Use `PascalCase` for classes and interfaces
- Use `UPPER_SNAKE_CASE` for constants
- Use descriptive names that convey intent

### Code Documentation

- Add JSDoc comments for public functions and classes
- Include parameter descriptions and return types
- Document complex logic with inline comments
- Update README.md if adding new features

## Workflow-Agnostic Principles

**IMPORTANT**: This project follows workflow-agnostic design principles.

### Do NOT:
- Hardcode specific workflow types in tools or executors
- Create workflow-specific logic in shared components
- Reference specific workflow names in generic utilities

### DO:
- Use dynamic workflow loading from configuration
- Keep tools generic and reusable
- Store workflow-specific logic in workflow definition files
- Use the workflow registry pattern

See [Workflow Agnostic Guidelines](.augment/rules/workflow-agnostic-tools.md) for details.

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run tests with UI
npm run test:ui
```

### Writing Tests

- Write unit tests for new functions and classes
- Test edge cases and error conditions
- Mock external dependencies (Jira API, file system)
- Aim for high test coverage

## Adding New Features

### Adding a New Tool

1. Create a new file in `src/tools/[category]/tool-[name].ts`
2. Implement the tool following the `ToolDefinition` interface
3. Export `tool` (definition) and `handler` (implementation)
4. The tool will be automatically registered (dynamic loading)
5. Add tests in `src/tools/[category]/tool-[name].test.ts`
6. Update documentation in `src/tools/README.md`

### Adding a New Workflow

1. Create workflow definition in `src/workflows/[workflow-name]/`
2. Define workflow steps in `workflow-definition.json`
3. Implement step handlers if needed
4. Add workflow documentation
5. Register workflow in the workflow registry
6. Add tests for workflow steps

See [Workflow Documentation](src/workflows/README.md) for detailed guidance.

### Adding a New Service Integration

1. Create service directory in `src/services/[service-name]/`
2. Create client in `src/services/[service-name]/[service-name]-client.ts`
3. Define types in `src/services/[service-name]/types.ts`
4. Create tools in `src/services/[service-name]/tools/`
5. Create configuration factory if needed
6. Add environment variables to `src/config/env-variables.ts`
7. Update `.env.example` with new variables
8. Add tests for service functionality
9. Document the integration in README.md

## Pull Request Process

1. **Before Submitting**:
   - Ensure all tests pass: `npm test`
   - Build succeeds: `npm run build`
   - Code follows style guidelines
   - Documentation is updated

2. **Submit Pull Request**:
   - Provide a clear title and description
   - Reference any related issues
   - List all changes made
   - Include screenshots/examples if applicable

3. **Review Process**:
   - Address reviewer feedback
   - Keep the PR focused and atomic
   - Squash commits if requested

4. **After Approval**:
   - PR will be merged by maintainers
   - Delete your feature branch

## Reporting Issues

### Bug Reports

When reporting bugs, please include:
- Clear description of the issue
- Steps to reproduce
- Expected vs actual behavior
- Environment details (OS, Node version, etc.)
- Error messages and stack traces
- Relevant configuration (sanitized)

### Feature Requests

When requesting features, please include:
- Clear description of the feature
- Use case and motivation
- Proposed implementation (if any)
- Potential impact on existing functionality

## Code Review Guidelines

### For Contributors

- Be open to feedback
- Respond to comments promptly
- Ask questions if unclear
- Update PR based on feedback

### For Reviewers

- Be respectful and constructive
- Focus on code quality and maintainability
- Check for adherence to workflow-agnostic principles
- Verify tests are comprehensive
- Ensure documentation is updated

## Project Structure

```
src/
├── index.ts                    # MCP server entry point
├── services/                   # External service integrations
│   └── jira/                  # Jira service
│       ├── jira-client.ts     # Jira API client
│       ├── types.ts           # Jira type definitions
│       └── tools/             # Jira-related tools
├── orchestration/              # Workflow orchestration
│   ├── tools/                 # Generic orchestration tools
│   └── workflows/             # Workflow implementations
│       ├── domain/            # Workflow domain logic
│       │   ├── workflow-factory-registry.ts  # Workflow factory registry
│       │   ├── workflow-initializer.ts       # Workflow initialization
│       │   └── workflow-executor.ts          # Workflow execution
│       ├── types/             # Workflow type definitions
│       ├── schemas.ts         # Workflow schemas
│       └── ac-refinement/     # AC Refinement workflow
│           ├── ac-refinement-workflow-factory.ts
│           └── tools/         # AC Refinement-specific tools
├── tools/                      # MCP tool registry
│   └── index.ts               # Tool registry
├── config/                     # Configuration management
│   └── env-variables.ts       # Environment variable definitions
└── utils/                      # Utility functions
    └── date-utils.ts          # Date utilities
```

## Resources

- [Model Context Protocol Documentation](https://modelcontextprotocol.io/)
- [Jira REST API Documentation](https://developer.atlassian.com/cloud/jira/platform/rest/v3/)
- [TypeScript Documentation](https://www.typescriptlang.org/docs/)
- [Workflow Documentation](src/workflows/README.md)
- [Tools Documentation](src/tools/README.md)

## Questions or Need Help?

For questions or assistance:
- Contact: subin.silwal@abrigo.com
- Review existing documentation in the repository
- Check the troubleshooting section in README.md

## License

By contributing, you agree that your contributions will be licensed under the MIT License.

