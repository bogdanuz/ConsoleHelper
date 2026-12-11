import { normalizeRows } from './normalizeRows';
import { alignLines, fillLineGaps, reconcileGlyphs } from './pdfReconcile';
import { glyphsToGrid, type PdfGlyph } from './pdfText';

export type PdfPageSources = {
  fileGlyphs: PdfGlyph[];
  imageGlyphs: PdfGlyph[];
  imageLines?: string[];
};

/** Rows in reading order, then the same tidy-up used for crooked on-screen tables. */
export function smartTableRows(glyphs: PdfGlyph[]): string[][] {
  return normalizeRows(glyphsToGrid(glyphs)).rows;
}

/** One reading line: file letters stay, picture words fill only real gaps. */
export function readingLine(file: string, image: string, imageLine = ''): string {
  const fileText = String(file || '').trim();
  const picture =
    !fileText && imageLine && lineKeepsMoreLetters(imageLine, [image]) ? imageLine : image || '';
  return fillLineGaps(fileText, picture);
}

/** Pages stay separate. A picture never replaces a line that already has file letters. */
export function composeReadingText(pages: PdfPageSources[]): string {
  const blocks = pages.map((page, index) => {
    const rows = alignLines(page.fileGlyphs, page.imageGlyphs);
    const lines = page.imageLines || [];
    const body = rows.length
      ? rows
          .map((row, lineIndex) => readingLine(row.file, row.image, lines[lineIndex] || ''))
          .filter(Boolean)
          .join('\n')
      : lines.filter(Boolean).join('\n');
    if (pages.length < 2) return body;
    const label = `Страница ${index + 1}`;
    return body ? `${label}\n${body}` : label;
  });
  return blocks.filter(Boolean).join('\n\n');
}

/** Table rows for one or many pages, with a page title when there is more than one. */
export function composeTablePages(pages: PdfPageSources[]): string[][] {
  const out: string[][] = [];
  pages.forEach((page, index) => {
    if (pages.length > 1) out.push([`Страница ${index + 1}`]);
    out.push(...smartTableRows(reconcileGlyphs(page.fileGlyphs, page.imageGlyphs)));
  });
  return out;
}

/** Edited field text becomes rows. A tab splits a line into cells. */
export function rowsFromScreenText(text: string): string[][] {
  return String(text || '')
    .split(/\n/)
    .map((line) => line.split('\t'))
    .filter((row) => row.some((cell) => cell.trim()));
}

/** The picture line kept more letters than the separate words, so use the whole line. */
export function lineKeepsMoreLetters(lineText: string, wordTexts: string[]): boolean {
  const line = lineText.replace(/\s/g, '');
  const words = wordTexts.join('').replace(/\s/g, '');
  return line.length > words.length + 1;
}
