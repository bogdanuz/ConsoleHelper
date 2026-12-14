/**
 * DOM card rows → useful Excel rows: drop ad inserts, scrub chrome, add headers.
 */

import { ensureCatalogHeaders } from './captureModes';
import { looksLikeTitle, parseRuNumber } from './parseRuNumber';
import { isJunkCell, scrubTableRows } from './scrubCells';

const AD_LABEL =
  /^(реклама|sponsor|sponsored|промо|партнёр|партнер|ad|promo)$/i;

/** True when a captured card looks like an ad insert between products. */
export function isAdCardRow(cells: string[]): boolean {
  const filled = cells.map((c) => String(c ?? '').trim()).filter(Boolean);
  if (!filled.length) return true;
  if (filled.some((c) => AD_LABEL.test(c))) return true;
  if (filled.some((c) => /реклама/i.test(c) && c.length <= 48)) return true;

  const junk = filled.filter((c) => isJunkCell(c)).length;
  if (junk >= filled.length) return true;

  const hasTitle = filled.some((c) => looksLikeTitle(c) && c.length >= 8);
  const hasPrice = filled.some((c) => parseRuNumber(c) !== null);
  // Badge-only / promo tiles without a product name or price
  if (!hasTitle && !hasPrice) return true;
  return false;
}

export function filterAdCardRows(rows: string[][]): {
  rows: string[][];
  dropped: number;
} {
  const kept = rows.filter((row) => !isAdCardRow(row));
  return { rows: kept, dropped: rows.length - kept.length };
}

/** Drop ads → scrub chrome → catalog header when the grid looks like a vitrine. */
export function prepareCardRows(input: string[][]): {
  rows: string[][];
  droppedAds: number;
  headerAdded: boolean;
} {
  const { rows: withoutAds, dropped } = filterAdCardRows(input);
  const scrubbed = scrubTableRows(withoutAds).rows;
  const { rows, added } = ensureCatalogHeaders(scrubbed);
  return { rows, droppedAds: dropped, headerAdded: added };
}
