---
name: a11y-keyboard-launcher
description: >-
  Keyboard and visible labels for the ConsoleHelper menu and the install
  page. Use when editing the launcher, search, Esc, Enter, Alt+Shift+H, or
  ARIA on the hub.
---

# Menu and hub keys

Source: `public/tools/launcher.js`, `src/ui/onboarding.ts`.

## Menu

- On open, focus the search field (placeholder «Поиск…»).
- Esc closes on the capture phase (`Escape`, `Esc`, or `code === 'Escape'`), then removes that listener. Do not leave the listener after close.
- Enter in the search activates the first visible tool button (`list.querySelector('button')`).
- No matches: the text «Ничего не найдено».
- Each row shows the tool name and the hint as text, and sets `title` to the hint. Do not ship an icon-only row.
- Panel colors stay high contrast: text `#e8eaed` on `#1e232b`, search field `#0e0f12`.
- While the page has not been reloaded, Alt+Shift+H opens the menu again (`e.code === 'KeyH'` with alt and shift). Bind it once (`__ch_hotkeyBound`). After F5 the bookmark is required again.
- Full bookmark: the screenshot row is disabled. See skill `hybrid-snippet-delivery`.
- Opening the menu again removes the previous panel.

## Hub

- Catalog search has `aria-label="Поиск"`.
- Install progress reads «Шаг N из 5».
- If copy fails, the command is in a textarea labeled «Команда закладки».

## Tests

`tests/unit/launcher-hotkey.test.ts`, `launcher-smoke.test.ts`, `tests/ux/onboarding.test.ts`.
