# Agent notes — ConsoleHelper

## Always

- Read `docs/STATUS.md` before starting work.
- Never delete → move to `fordelete/` with date + reason (`fordelete/` is gitignored — local only).
- After changes: update STATUS, CHANGELOG `[Unreleased]`, active sprint. If no sprint is active, STATUS + CHANGELOG are enough.
- New logic → tests; run `npm test` / `npm run verify` before commit.
- Always end meaningful work with: version (and bump if needed) + ready-to-paste commit message for the owner.
- Never `git commit` or `git push`. The owner commits in GitHub Desktop.

## Skills

Inventory: `docs/SKILLS.md`.

Project (`.cursor/skills/`):

- `consolehelper-core` — tool contract and which skill to open
- `hybrid-snippet-delivery` — ordinary bookmark and full bookmark
- `table-normalize` — лишние строки, «Умная вёрстка»
- `tool-panel-ux` — tool window labels, close, progress, no layout jump
- `excel-export` — SheetJS `.xlsx` and fallback `.xls`
- `a11y-keyboard-launcher` — search, Esc, Enter, Alt+Shift+H
- `simple-onboarding-wizard` — five install steps
- `github-pages-release` — version and Actions deploy
- `project-docs` — which doc file to edit

No personal skills folder. Do not install marketplace PDF, Excel, or Python Playwright skills.

## Stack

Vite + TypeScript + Vitest. In-page tools = IIFE in `public/tools/`. Libraries from `public/vendor/` only.
