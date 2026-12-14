/**
 * Exact duplicate data rows (after name+id merge etc.) — for status + highlight (§8.7).
 * No new columns.
 */

import { rowFingerprint } from './mergeCapture';

export type DuplicateRowsInfo = {
  /** Row indexes (0-based) that repeat an earlier row. Header index 0 is never flagged. */
  duplicateIndexes: number[];
  /** How many rows are copies (not counting the first occurrence). */
  count: number;
};

/**
 * Find exact duplicate rows. First row is treated as header when `hasHeader` is true.
 */
export function findDuplicateRows(rows: string[][], hasHeader = true): DuplicateRowsInfo {
  const start = hasHeader && rows.length ? 1 : 0;
  const seen = new Set<string>();
  const duplicateIndexes: number[] = [];
  for (let i = start; i < rows.length; i++) {
    const fp = rowFingerprint(rows[i]!);
    if (!fp) continue;
    if (seen.has(fp)) duplicateIndexes.push(i);
    else seen.add(fp);
  }
  return { duplicateIndexes, count: duplicateIndexes.length };
}
