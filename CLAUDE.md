# CLAUDE.md

This file provides guidance to AI assistants (Claude and others) working with this repository.

## Repository Status

This repository is currently **empty** — it has been initialized but contains no source code, configuration, or documentation yet. This CLAUDE.md serves as a foundation to be updated as the project evolves.

## Getting Started

When the project is bootstrapped, update this file with:

1. **Project overview** — what the project does and its purpose
2. **Tech stack** — languages, frameworks, and major libraries
3. **Directory structure** — explanation of top-level directories and key files
4. **Development setup** — how to install dependencies and run the project locally
5. **Build and dev commands** — the exact commands to build, start, test, and lint
6. **Testing approach** — test framework, how to run tests, and coverage expectations
7. **Code conventions** — naming, formatting, and structural patterns to follow
8. **Architecture overview** — key design decisions and patterns used

---

## General Conventions for AI Assistants

Until this project is populated with code, follow these general best practices:

### Code Quality
- Write clear, self-documenting code; add comments only where logic is non-obvious
- Prefer editing existing files over creating new ones
- Avoid over-engineering — implement only what is needed now, not hypothetical future requirements
- Do not add error handling for impossible scenarios; trust framework guarantees

### Git Workflow
- Branch names follow the pattern: `claude/<descriptor>-<session-id>`
- Write concise, descriptive commit messages that explain *why*, not just *what*
- Never force-push to `main` or `master`
- Always run tests and linting before committing

### Security
- Never commit secrets, credentials, or `.env` files
- Validate all input at system boundaries (user input, external APIs)
- Avoid introducing OWASP Top 10 vulnerabilities (SQLi, XSS, command injection, etc.)

### File Management
- Do not create documentation files (e.g., additional `.md` files) unless explicitly requested
- Do not commit binary files or build artifacts
- Keep the repository root clean — configuration files belong at the root, source code in `src/` or equivalent

---

## Updating This File

As the project grows, replace the placeholder sections above with accurate, project-specific information. Keep this file up to date — it is the primary reference for any AI assistant working in this codebase.
