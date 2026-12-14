import { colsN } from './buildGrid';
import { looksLikeTitle, parseRuNumber } from './parseRuNumber';

/**
 * «Текст → таблица» often cuts a card shelf by screen columns:
 * 3 products side by side → 3 Excel columns of mush.
 * Detect that shape and flip to one row per card.
 */

function columnCells(rows: string[][], col: number): string[] {
  return rows.map((r) => String(r[col] ?? '').trim()).filter(Boolean);
}

function columnLooksLikeCardStack(cells: string[]): boolean {
  if (cells.length < 2) return false;
  const titles = cells.filter((t) => looksLikeTitle(t)).length;
  const nums = cells.filter(
    (t) =>
      parseRuNumber(t) !== null ||
      /^\d+[\s\u00a0]*отзыв/i.test(t) ||
      /%$/.test(t) ||
      /^[1-5]([.,]\d+)?\s*★?$/.test(t),
  ).length;
  return titles >= 1 && nums >= 1 && titles + nums >= Math.ceil(cells.length * 0.55);
}

/** True when the grid is a horizontal shelf of product cards. */
export function looksLikeCardShelf(rows: string[][]): boolean {
  if (!rows.length) return false;
  const cols = colsN(rows);
  if (cols < 3 || rows.length < 2) return false;
  let cardish = 0;
  for (let c = 0; c < cols; c++) {
    if (columnLooksLikeCardStack(columnCells(rows, c))) cardish++;
  }
  return cardish >= 3 || (cols >= 4 && cardish >= Math.ceil(cols * 0.6));
}

/**
 * Each screen column becomes one Excel row (title + metrics of that card).
 */
export function reshapeCardShelf(rows: string[][]): string[][] {
  const cols = colsN(rows);
  const out: string[][] = [];
  for (let c = 0; c < cols; c++) {
    const cells = columnCells(rows, c);
    if (cells.length) out.push(cells);
  }
  return out;
}

/** Detect + reshape; leave untouched when not a shelf. */
export function maybeReshapeCardShelf(rows: string[][]): {
  rows: string[][];
  reshaped: boolean;
} {
  if (!looksLikeCardShelf(rows)) return { rows, reshaped: false };
  return { rows: reshapeCardShelf(rows), reshaped: true };
}
