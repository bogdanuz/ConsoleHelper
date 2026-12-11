---
name: github-pages-release
description: >-
  Releases the ConsoleHelper site on GitHub Pages with SemVer and the
  changelog. Use when bumping the version, writing release notes, or
  describing how the owner publishes the hub.
---

# GitHub Pages release

The owner publishes from GitHub Desktop. Do not push unless they ask.

Live site: `https://bogdanuz.github.io/ConsoleHelper/`  
Repo: `bogdanuz/ConsoleHelper`  
Vite `base`: `/ConsoleHelper/`

## When the site should change

1. `npm run verify` is green (unit, build, e2e).
2. Bump `package.json`. Move CHANGELOG `[Unreleased]` to `[x.y.z] — date`. Rules: `docs/VERSIONING.md`. A docs-only note stays on the current version.
3. Deploy is GitHub Actions workflow **Deploy GitHub Pages**. There is no `gh-pages` branch (decision D2 in `docs/DECISIONS.md`).
4. Put the live URL in `docs/STATUS.md`.

Owner clicks, written in `docs/DEPLOY.md`: Commit → Push origin → Actions green (about 2–5 minutes) → Ctrl+F5 on the site.

`fordelete/`, `concept/`, and `node_modules/` stay off GitHub.
