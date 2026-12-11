---
name: project-docs
description: >-
  Maintains ConsoleHelper docs: STATUS, ROADMAP, CHANGELOG, decisions,
  sprints, and README. Use when finishing a task, starting a sprint, changing
  scope, or when the user asks for status, plan, or documentation updates.
---

# Project docs

Which files to touch after a step is the always-on rule `docs-sync`. This skill is the map.

| Need | File |
|------|------|
| What now | `docs/STATUS.md` |
| Plan | `docs/ROADMAP.md` |
| Level plan | `docs/PLAN.md` |
| History | `docs/CHANGELOG.md` `[Unreleased]` until a release |
| Why a product choice | `docs/DECISIONS.md` |
| How built | `docs/architecture/OVERVIEW.md` |
| Sprint tasks | `docs/sprints/sprint-N.md` |
| Skills inventory | `docs/SKILLS.md` |
| Version rules | `docs/VERSIONING.md` |
| How the owner publishes | `docs/DEPLOY.md` |
| Public intro | `README.md` |

## Sprint close

- Mark the definition-of-done checkboxes.
- Move leftover tasks into the next sprint file.
- Bump the stage marker in `docs/ROADMAP.md`.

Do not reopen a closed sprint to log a new note. If no sprint file is active, put the next step in STATUS and a CHANGELOG bullet.

README changes only when the public scenario or the root layout changes.
