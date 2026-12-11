---
name: pdf-browser
description: >-
  Reads a PDF inside the ConsoleHelper page with pdf.js and in-browser
  recognition, then shows page text or a table and downloads Excel in the same
  window. Use when editing PDF → текст, page or region or whole file, glyphs,
  reconcile, tesseract, or the Excel button on the PDF screen.
---

# PDF in the browser

One tool: `public/tools/pdf-to-text.js`. There is no separate recognition button. Decision D18.

## Screen

- Top: page arrows, «Страница N из M», «Эта страница», «Обведённый кусок», «Весь файл», «Мельче», «Крупнее», «Свернуть окно», «Закрыть».
- Right side: «Как на странице» or «Таблица», then «Скопировать» and «Скачать Excel».
- Zoom changes only the picture the person sees (`viewScale`, start 1.25). Recognition uses its own larger picture.
- «Скачать Excel» and «Скопировать» use what is on screen. Edits in the field win over the coordinate grid. Fallback file: skill `excel-export`.
- «Закрыть» removes the tool. «Свернуть окно» hides it; the small card still has «Закрыть инструмент».
- The side-by-side lines stay: «Из файла» and «С картинки». They scroll in their own box and do not shrink the field.
- The progress row keeps its height (`visibility`, not `display:none`).

## Field

- File letters appear first and stay. Picture words are appended only when they are not already in that line (`fillLineGaps`). A misread of the same word is not appended.
- A line with no file letters uses the picture. A fuller picture line (`lineKeepsMoreLetters`) is used only then.
- If the person already edited the field, a finished picture does not replace it. Status: «Картинка готова. Поле не менял: ты уже правил текст.»
- Several pages are separate blocks titled «Страница N». Do not stack pages by shifting `y`.

## Recognition

- tesseract.js from `public/vendor/tesseract/`. Languages `rus+eng`. Cache key `ch-ocr-v1` until the dictionary files change.
- Recognition picture scale is about 300 dpi, capped at 2400 px on the long side (`300/72` and `2400 / longest`).
- Drop words with confidence below 40. Missing confidence is kept.
- Page mode `tessedit_pageseg_mode`: `6` while the view is «Таблица», otherwise `3`. Cache per page and mode.
- Do not set `preserve_interword_spaces`.

## Do not

- Load pdf.js, the worker, or tesseract from a CDN. `getDocument({ data })` uses the file bytes.
- Open a second editor for the Excel button. `openTable` stays unwired.
- Send the file to another server.

## Tests

`tests/unit/pdfText.test.ts`, `pdfView.test.ts`, `pdfReconcile.test.ts`, `pdf-tool.test.ts`.
