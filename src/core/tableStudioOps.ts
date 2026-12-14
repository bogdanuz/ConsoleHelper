/** Pure grid ops for Table Studio (testable without DOM). */

import { parseRuNumber } from './parseRuNumber';

export function cloneGrid(rows: string[][]): string[][] {
  return rows.map((r) => [...r]);
}

/** Row is empty or every non-blank cell is numeric zero. */
export function isAllZeroRow(row: string[]): boolean {
  if (!row?.length) return true;
  let sawNumber = false;
  for (const cell of row) {
    const t = String(cell ?? '').trim();
    if (!t) continue;
    const n = parseRuNumber(t);
    if (n === null) return false;
    sawNumber = true;
    if (n !== 0) return false;
  }
  return sawNumber;
}

/**
 * Drop data rows that are all zeros (and optionally empty).
 * Keeps header when hasHeader.
 */
export function removeAllZeroRows(
  rows: string[][],
  opts?: { hasHeader?: boolean; dropEmpty?: boolean },
): { rows: string[][]; removed: number } {
  const hasHeader = opts?.hasHeader !== false;
  const dropEmpty = opts?.dropEmpty !== false;
  if (!rows.length) return { rows: [], removed: 0 };
  const out: string[][] = [];
  let removed = 0;
  rows.forEach((row, i) => {
    if (hasHeader && i === 0) {
      out.push([...row]);
      return;
    }
    const empty = row.every((c) => !String(c ?? '').trim());
    if (empty && dropEmpty) {
      removed += 1;
      return;
    }
    if (isAllZeroRow(row)) {
      removed += 1;
      return;
    }
    out.push([...row]);
  });
  return { rows: out, removed };
}

export function setCell(
  rows: string[][],
  rowIndex: number,
  colIndex: number,
  value: string,
): string[][] {
  const next = cloneGrid(rows);
  const row = next[rowIndex];
  if (!row) return next;
  while (row.length <= colIndex) row.push('');
  row[colIndex] = value;
  return next;
}

export function deleteRow(rows: string[][], rowIndex: number): string[][] {
  if (rowIndex < 0 || rowIndex >= rows.length) return cloneGrid(rows);
  return rows.filter((_, i) => i !== rowIndex);
}

export function padGrid(rows: string[][]): string[][] {
  const w = Math.max(0, ...rows.map((r) => r.length));
  return rows.map((r) => {
    const copy = [...r];
    while (copy.length < w) copy.push('');
    return copy;
  });
}

/** Swap / move one column; no-op when indexes are out of range. */
export function moveColumn(rows: string[][], from: number, to: number): string[][] {
  const grid = padGrid(rows);
  const w = Math.max(0, ...grid.map((r) => r.length));
  if (from < 0 || to < 0 || from >= w || to >= w || from === to) return grid;
  return grid.map((row) => {
    const next = [...row];
    const [piece] = next.splice(from, 1);
    next.splice(to, 0, piece ?? '');
    return next;
  });
}

/** Move one data row; no-op when indexes are out of range. */
export function moveRow(rows: string[][], from: number, to: number): string[][] {
  if (from < 0 || to < 0 || from >= rows.length || to >= rows.length || from === to) {
    return cloneGrid(rows);
  }
  const next = cloneGrid(rows);
  const [piece] = next.splice(from, 1);
  if (!piece) return cloneGrid(rows);
  next.splice(to, 0, piece);
  return next;
}

/** Columns where every cell is blank (optionally skip header row). */
export function emptyColumnIndexes(
  rows: string[][],
  opts?: { hasHeader?: boolean },
): number[] {
  const grid = padGrid(rows);
  if (!grid.length) return [];
  const w = Math.max(0, ...grid.map((r) => r.length));
  const start = opts?.hasHeader && grid.length ? 1 : 0;
  const out: number[] = [];
  for (let c = 0; c < w; c++) {
    let empty = true;
    for (let r = start; r < grid.length; r++) {
      if (String(grid[r]?.[c] ?? '').trim()) {
        empty = false;
        break;
      }
    }
    if (empty) out.push(c);
  }
  return out;
}

/** Remap `r:c` keys after a column move. */
export function remapSelectionAfterColumnMove(
  selected: Iterable<string>,
  from: number,
  to: number,
): string[] {
  const next: string[] = [];
  for (const key of selected) {
    const [rs, cs] = key.split(':');
    const r = Number(rs);
    const c = Number(cs);
    if (!Number.isFinite(r) || !Number.isFinite(c)) continue;
    let nc = c;
    if (c === from) nc = to;
    else if (from < to && c > from && c <= to) nc = c - 1;
    else if (from > to && c >= to && c < from) nc = c + 1;
    next.push(`${r}:${nc}`);
  }
  return next;
}

/** Remap hidden column indexes after a column move. */
export function remapHiddenAfterColumnMove(
  hidden: Iterable<number>,
  from: number,
  to: number,
): number[] {
  const out: number[] = [];
  for (const h of hidden) {
    let n = h;
    if (h === from) n = to;
    else if (from < to && h > from && h <= to) n = h - 1;
    else if (from > to && h >= to && h < from) n = h + 1;
    out.push(n);
  }
  return out;
}

/** Rows ↔ columns. Empty grid stays empty. */
export function transposeGrid(rows: string[][]): string[][] {
  const grid = padGrid(rows);
  if (!grid.length) return [];
  const w = Math.max(0, ...grid.map((r) => r.length));
  if (!w) return grid.map(() => []);
  const out: string[][] = [];
  for (let c = 0; c < w; c++) {
    const row: string[] = [];
    for (let r = 0; r < grid.length; r++) row.push(String(grid[r]?.[c] ?? ''));
    out.push(row);
  }
  return out;
}

/** Clamp a pixel width for a studio column. */
export function clampColumnWidth(px: number, min = 48, max = 480): number {
  const n = Math.round(Number(px) || 0);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

/** From this many data rows the studio paints only the visible window. */
export const STUDIO_VIRTUAL_FROM = 400;

export type VisibleRowWindow = {
  start: number;
  end: number;
  padTop: number;
  padBottom: number;
  virtual: boolean;
};

/**
 * Which rows to paint in a tall grid (scroll window + overscan).
 * `end` is exclusive.
 */
export function visibleRowWindow(
  total: number,
  scrollTop: number,
  viewHeight: number,
  rowHeight = 36,
  overscan = 8,
): VisibleRowWindow {
  const n = Math.max(0, Math.floor(Number(total) || 0));
  const h = Math.max(8, Math.floor(Number(rowHeight) || 36));
  const vh = Math.max(h, Math.floor(Number(viewHeight) || h));
  const over = Math.max(0, Math.floor(Number(overscan) || 0));
  if (n <= STUDIO_VIRTUAL_FROM) {
    return { start: 0, end: n, padTop: 0, padBottom: 0, virtual: false };
  }
  const top = Math.max(0, Number(scrollTop) || 0);
  const start = Math.max(0, Math.floor(top / h) - over);
  const count = Math.ceil(vh / h) + over * 2;
  const end = Math.min(n, start + count);
  return {
    start,
    end,
    padTop: start * h,
    padBottom: Math.max(0, (n - end) * h),
    virtual: true,
  };
}

/**
 * Drop only blank rows at the end (keep empty gaps in the middle).
 * When hasHeader, never drop the first row.
 */
export function removeTrailingEmptyRows(
  rows: string[][],
  opts?: { hasHeader?: boolean },
): { rows: string[][]; removed: number } {
  const hasHeader = opts?.hasHeader === true;
  if (!rows.length) return { rows: [], removed: 0 };
  const minKeep = hasHeader ? 1 : 0;
  let end = rows.length;
  while (end > minKeep) {
    const row = rows[end - 1]!;
    if (row.every((c) => !String(c ?? '').trim())) end -= 1;
    else break;
  }
  return {
    rows: rows.slice(0, end).map((r) => [...r]),
    removed: rows.length - end,
  };
}

/**
 * Row indexes that match a text filter.
 * `col` null / negative → any column; otherwise only that column.
 */
export function filterRowsByColumn(
  rows: string[][],
  query: string,
  col: number | null = null,
): number[] {
  const q = String(query || '')
    .trim()
    .toLowerCase();
  const out: number[] = [];
  rows.forEach((row, i) => {
    if (!q) {
      out.push(i);
      return;
    }
    if (col == null || col < 0) {
      if (row.some((c) => String(c ?? '')
        .toLowerCase()
        .includes(q))) {
        out.push(i);
      }
      return;
    }
    if (
      String(row[col] ?? '')
        .toLowerCase()
        .includes(q)
    ) {
      out.push(i);
    }
  });
  return out;
}

/** Distinct non-empty cell texts in one column (for header autofilter). */
export function uniqueColumnValues(
  rows: string[][],
  col: number,
  limit = 40,
): string[] {
  const max = Math.max(1, Math.floor(Number(limit) || 40));
  const seen = new Set<string>();
  const out: string[] = [];
  const cap = Math.max(max, 200);
  for (const row of rows || []) {
    const v = String(row?.[col] ?? '').trim();
    if (!v) continue;
    const key = v.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(v);
    if (out.length >= cap) break;
  }
  out.sort((a, b) => a.localeCompare(b, 'ru', { numeric: true, sensitivity: 'base' }));
  return out.slice(0, max);
}

/** Narrow the autofilter list as the person types. */
export function filterColumnValuesByQuery(values: string[], query: string): string[] {
  const q = String(query || '')
    .trim()
    .toLowerCase();
  if (!q) return [...(values || [])];
  return (values || []).filter((v) => String(v).toLowerCase().includes(q));
}

/** Exact cell match in one column (case-insensitive, trimmed). */
export function filterRowsByExactColumn(
  rows: string[][],
  col: number,
  value: string,
): number[] {
  const want = String(value || '')
    .trim()
    .toLowerCase();
  if (!want || col < 0) return (rows || []).map((_, i) => i);
  const out: number[] = [];
  (rows || []).forEach((row, i) => {
    if (
      String(row?.[col] ?? '')
        .trim()
        .toLowerCase() === want
    ) {
      out.push(i);
    }
  });
  return out;
}
