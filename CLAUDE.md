# CLAUDE.md

This file provides guidance to AI assistants (Claude and others) working with this repository.

## Project Overview

**ブリッジ・ブリッツ (Bridge Blitz)**: a portrait, mobile-first browser game in the style of
"shooter runner" ad games. The player drags left/right; the squad fires automatically.
Shooting `+N` gates raises their value, walking through them adds or multiplies soldiers,
shooting crates drops support weapons (gatling turret, helicopter, extra soldiers, power-up),
and each stage ends with a boss. Coins buy persistent upgrades (squad size, damage, fire rate).

## Tech Stack

- One self-contained file: `src/index.html` (HTML + CSS + vanilla JS, Canvas 2D). No build step, no dependencies.
- Fonts come from Google Fonts (Dela Gothic One, M PLUS Rounded 1c) with system fallbacks.
- Progress is saved in `localStorage` under the key `bridge-blitz-v1`.

## Running

Open `src/index.html` in a browser (double-click or `file://`). For a phone-sized view use
the browser's device emulation. There are no tests or linters yet. Check changes by playing,
or headlessly with Playwright (Chromium is preinstalled in cloud sessions).

## Code Map (`src/index.html` script)

- **Camera & projection**: `pj(x, y, z)` projects world units (x across the bridge, y up, z forward)
  into a 720-wide logical canvas. `solveCamera()` adapts the pitch to the screen height so the
  squad sits at 77% height and about 48 units of road are always visible.
- **Stage layout**: `buildStage(s)` returns a list of track events (`pair`, `column`, `crate`, `horde`,
  `brute`, `boss`) that `spawnAhead()` instantiates as the track scrolls.
- **Balance knobs**: `sc` (per-stage HP scale), `HORDE_BASE`, `gateStep()`, boss HP in `buildStage`
  plus `count * 8` at spawn, fire rate in `fireSquad()`, `UPG` costs. Hordes and boss HP grow with
  the current squad size on purpose, so big squads still get a fight.
- **Rendering**: sprites pre-rendered once (`buildSprites`), with scene objects depth-sorted far to near.
- **Menus/HUD**: DOM overlays (`#scrTitle`, `#scrResult`, `#hud`). Their sizes use container query
  units (`cqw`/`cqh`) relative to `#game`.

## Conventions

- Keep the game a single dependency-free file unless it clearly outgrows that.
- UI text is Japanese. Code identifiers and comments are English.
- Respect `prefers-reduced-motion` (screen shake and UI pulses are disabled under it).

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
