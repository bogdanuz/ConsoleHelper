---
name: excel-export
description: >-
  Builds ConsoleHelper spreadsheets in the browser with the vendored SheetJS
  library, Russian numbers, and a fallback file when that library does not
  open. Use when editing Excel download, .xlsx, .xls, exportXlsx, or the
  fallback spreadsheet.
---

# Excel in the browser

SheetJS lives at `public/vendor/xlsx.full.min.js`. `public/tools/table-studio.js` loads it. On a foreign site the full bookmark still points vendor files at the Pages address (skill `hybrid-snippet-delivery`).

## Values

`gridToAoa` in `src/core/exportXlsx.ts`:

- `parseRuNumber` turns `12 763,50` into a real number (space = thousands, comma = fraction).
- A percent (`74%`) stays text. `isPercentText` wins over the number parser.
- Empty cells and dashes (`—`, `-`) stay text.

`buildXlsxArrayBuffer` writes one sheet named `Sheet1`, book type `xlsx`.

## If the library does not open

Download the HTML table from `toExcelHtml` (`src/core/exportTable.ts`) as `.xls` and set the status to «Скачан запасной файл .xls.» The button must work again after a throw. Same fallback inside the PDF window.

File names look like `export_YYYY-MM-DD-HH-MM-SS.xlsx` (or `.xls`).

CSV uses `;`. TSV stays available. Do not drop those paths when changing Excel.

On-screen numeric cells align right. A click-sum uses `parseRuNumber` on the selected cells.

## Do not

- Use Python, openpyxl, or LibreOffice. This export is values in the browser, not a formula workbook.
- Fetch SheetJS from a CDN.

## Tests

`tests/unit/exportXlsx.test.ts`, `exportTable.test.ts`, and the PDF fallback cases in `tests/unit/pdf-tool.test.ts`.
