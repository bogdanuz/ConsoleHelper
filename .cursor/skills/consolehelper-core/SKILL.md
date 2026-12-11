---
name: consolehelper-core
description: >-
  Guides ConsoleHelper architecture and the in-page tool contract. Use when
  adding a tool, changing the launcher or the Pages catalog, or choosing
  between DOM, PDF, screenshot, and paste.
---

# ConsoleHelper core

Static site on GitHub Pages plus a bookmark that runs tools on the page that has the table. No accounts, no server, no browser extension. The hub cannot read another tab.

Two bookmarks (ordinary and full) are specified in skill `hybrid-snippet-delivery`.

## Tool contract

- File: `public/tools/<id>.js` as an IIFE.
- Register the same id in `public/tools.json` and in the hub catalog (`src/ui/catalog.ts`). Hints on the site and in the menu match.
- Re-running destroys the previous UI (`window.__ch_<id>`).
- Read the page. Overlays only. Do not write into the host page's data.

## Shared algorithms

Implement once in `src/core/`, test in `tests/unit/`, then keep the in-page copy in sync. The page tool is a single file the bookmark can run.

## Which path

| Need | Where |
|------|--------|
| Crooked on-screen table | skill `table-normalize` |
| PDF file | skill `pdf-browser` |
| Excel file | skill `excel-export` |
| Menu keys | skill `a11y-keyboard-launcher` |
| Install steps | skill `simple-onboarding-wizard` |

## Also

- [docs/architecture/OVERVIEW.md](../../../docs/architecture/OVERVIEW.md)
- Vendored libraries only, from `public/vendor/`. No CDN.
