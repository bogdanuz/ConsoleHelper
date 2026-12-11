---
name: table-normalize
description: >-
  Turns a crooked on-screen table into flat rows: merge a title plus a code,
  drop empty or all-zero rows, parse Russian numbers, and keep a no-rewrite
  view. Use when fixing лишние строки, умная вёрстка, name plus id, or the
  path from capture to Excel.
---

# Table normalize

One record often paints as two text lines (title, then a short code). A spatial parser then emits an extra row. Goal: N records → N rows, or N rows with the code in its own column.

## Screen path

1. Take — outlined area, a DOM table, cards, or a paste.
2. Clean — «Умная вёрстка» runs `normalizeRows`. It turns on by itself when the tidy grid differs from the raw grid. «Как на странице» leaves the grid alone.
3. Show — Table Studio: filter, click to select, double-click to edit, click-sum.
4. Download — Excel / TSV / CSV. Spreadsheet rules: skill `excel-export`.

Switching view asks «Собрать заново? Правки пропадут.» when the grid was edited.

## Pipeline

1. Rows (`string[][]`) from DOM, `buildGrid`, PDF `glyphsToGrid`, or paste.
2. Continuation rows that look like a code merge into the previous row, or split into a name column plus a code column.
3. Optional trailing `(label)` (`extractDept`, pattern in `normalizeRows.ts`) becomes its own column. Do not invent a real department name.
4. Drop empty rows and all-zero metric rows only when that option is on.
5. Russian numbers are parsed at export time, not by destroying the text grid.

## When a row continues the previous one

Most of these are true:

- Few non-empty cells (usually one), under the name column.
- Text matches `looksLikeId` in `src/core/parseRuNumber.ts` (short code, not a money amount).
- The previous row's first cell looks like a title (`looksLikeTitle`).

## API

- `normalizeRows(rows, options)` → `{ rows, meta }` (`src/core/normalizeRows.ts`, options in `src/core/types.ts`)
- `parseRuNumber(text)` → `number | null`
- `buildGrid(fragments, merge, gap)` → `string[][]`
- PDF tables call `smartTableRows` (skill `pdf-browser`)

## Tests

Add a fixture: doubled rows in, merged rows out, including an extra-row case. Existing files: `tests/unit/normalizeRows.test.ts`, `sample-extra-rows-normalize.test.ts`, `sample-id-variants-normalize.test.ts`.

## Do not

- Merge rows that do not share a column shape.
- Remove «Как на странице».
