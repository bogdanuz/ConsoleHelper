---
name: simple-onboarding-wizard
description: >-
  Edits the ConsoleHelper install wizard for a non-developer. Use when
  changing hub steps, copy, bookmark instructions, keyboard hints, or the
  first-run screen.
---

# Install wizard

Source of truth: `ONBOARDING_STEPS` in `src/ui/onboarding.ts`. Five screens, one job each:

1. Что это — «Начать»
2. Скопируй команду — «Скопировать» only on this step. Success line: «Скопировано. Теперь нажми «Продолжить».»
3. Сделай закладку — Windows `Ctrl+Shift+B`, Mac `Shift+Command+B`, then paste with `Ctrl+V`. Name: ConsoleHelper.
4. Открой меню на сайте — open the page that has the table first. The bookmark is not an empty tab. Until refresh: `Alt+Shift+H`.
5. Что выбрать в меню — «К описанию инструментов»

## Rules

- One primary button per screen. Do not explain browser limits inside the steps (decision D7).
- Keys on the screen are only the ones above. Do not add `F12`, `Ctrl+S`, or `Ctrl+P`.
- If copy fails: show the command in the textarea and «Не удалось скопировать. Выдели команду ниже и нажми Ctrl+C.»
- The full bookmark is not a wizard step. It is the section «Что делать, если меню не загрузилось?» under the wizard (skill `hybrid-snippet-delivery`).
- Language: product-voice rule. Gloss any new term in the same sentence.

## Tests

`tests/ux/onboarding.test.ts`, `onboarding-dom.test.ts`, `copy-error.test.ts`.
