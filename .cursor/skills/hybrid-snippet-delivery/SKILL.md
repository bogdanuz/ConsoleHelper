---
name: hybrid-snippet-delivery
description: >-
  Keeps ConsoleHelper's ordinary bookmark and the full bookmark on the same
  tool list. Use when changing the bookmark, a failed fetch, CSP, the fat
  bundle, or copy-loader text on the hub.
---

# Two bookmarks, one catalog

Both paths use the same ids from `public/tools.json`.

## Ordinary bookmark

Short `javascript:` command. It sets `window.__CH_BASE__` to the Pages tools URL, `fetch`es `launcher.js` and each tool with `?` + `Date.now()`, then `eval`s. This is the copy step in the install wizard.

Screenshot works only from this bookmark, because the full bookmark does not embed html2canvas.

## Full bookmark

`public/fat-bookmarklet.txt`, rebuilt by `npm run build:fat` (`scripts/build-fat-bookmarklet.mjs`).

- Embeds the launcher, the table tools, and Table Studio. Sets `window.__CH_BUNDLE__`, `__CH_BASE__`, `__CH_VERSION__`.
- `__CH_BASE__` stays the Pages tools URL so SheetJS can still load on a foreign site.
- Does not embed html2canvas. In the menu the screenshot row is disabled and says «Скриншот откроется только из обычной закладки».
- After a ConsoleHelper update the owner copies this bookmark again. The embedded copy does not pick up a new deploy by itself.

Hub block under the wizard: «Что делать, если меню не загрузилось?» Button: «Скопировать полную закладку». The page may say the browser showed `Failed to fetch`.

## Tests

`tests/unit/fat-bookmarklet.test.ts`, `tests/ux/bookmarklet.test.ts`.
