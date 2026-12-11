---
name: tool-panel-ux
description: >-
  Layout and wording for ConsoleHelper in-page tool panels. Use when editing
  a tool window, its buttons, status line, progress, close control, or overlay.
---

# Tool panel

Applies to the menu, «Текст → таблица», «Найти таблицы», «Карточки → таблица», «PDF → текст», «Скриншот», and the editor.

## Window

- Dark panel (`#171a1f` / `#121418`), text `#e8eaed`, one main action in blue (`#0b5cad`) or green for download (`#1a7f37`).
- The close control is a button labeled «Закрыть». Esc closes the top layer. A second Esc may close the tool when a nested editor is open; say so in the status.
- Opening the tool again removes the previous one.
- A progress row does not push the text that is already on screen. Reserve its height; hide it with visibility, not by removing the block.
- Errors stay in the panel. Do not call `alert`.

## Words

- The label says what will happen on the screen. Gloss a new term in the same sentence.
- Do not use a lone symbol as the only label (`✕`, an eye, a refresh arrow).
- Hints match the button. Do not describe a different mode than the one that runs.

## Fit

- On a narrow window, do not stack the page and the text into an unreadable pile when they are one tool (`flex-wrap: nowrap` plus scroll).
- «Текст → таблица» keeps «Как на странице» and «Умная вёрстка». Do not rename them and do not change when the smart layout turns on by itself.
