import {
  isZeroish,
  looksLikeAuthorToken,
  looksLikeId,
  looksLikeTitle,
  parseRuNumber,
} from './parseRuNumber';
import { scrubTableRows } from './scrubCells';
import type { NormalizeOptions, NormalizeResult } from './types';

const DEPT_RE = /\s*\(([^)]{1,32})\)\s*$/;

function nonEmptyCount(row: string[]): number {
  return row.filter((c) => c.trim()).length;
}

/** Short code the old id patterns miss: one token, not a number, not a sentence. */
function looksLikeLooseCode(text: string): boolean {
  const t = text.trim();
  if (!t || t.length > 16 || /\s/.test(t)) return false;
  if (parseRuNumber(t) !== null || looksLikeId(t)) return false;
  if (!/[A-Za-zА-Яа-я]/.test(t)) return false;
  return /\d/.test(t) || /[-_]/.test(t);
}

function looseTokenFromRow(row: string[]): string {
  const cells = row.map((c) => c.trim()).filter(Boolean);
  if (cells.length !== 1) return '';
  return looksLikeLooseCode(cells[0] ?? '') ? cells[0]! : '';
}

function idTokenFromRow(row: string[]): string {
  const cells = row.map((c) => c.trim());
  const first = cells[0] ?? '';
  if (looksLikeId(first)) return first;
  return cells.slice(1).find((c) => looksLikeId(c)) ?? '';
}

/** Price, rating, forum stats — typical “tail” under a title. */
function looksLikeMetricCell(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  if (parseRuNumber(t) !== null) return true;
  if (/^\d([.,]\d+)?\s*★?$/.test(t)) return true;
  if (/^\d+([.,]\d+)?\s*\/\s*5$/.test(t)) return true;
  if (/^\d+[\s\u00a0]*(отзыв|ответ|сообщ|коммент|сид|пир|скачиван)/i.test(t)) return true;
  if (/^-?\d+\s*%$/.test(t)) return true;
  if (/^\d+([.,]\d+)?\s*(б|байт|bytes?|kb|mb|gb|tb|кб|мб|гб|тб)\.?$/i.test(t)) return true;
  if (/^(вчера|сегодня|завтра)$/i.test(t)) return true;
  if (/^\d{1,2}[./]\d{1,2}([./]\d{2,4})?$/.test(t)) return true;
  if (/^\d+\s*(мин|час|ч|дн|день|дня|дней|нед)[а-я]*\.?$/i.test(t)) return true;
  return false;
}

/** Long multi-word title — typical forum topic, safe to attach a nick. */
function titleLooksLikeTopic(text: string): boolean {
  const t = text.trim();
  return t.length >= 16 && /\s/.test(t);
}

/** Stats and/or a nick under a topic title → same Excel row. */
function isTopicContinuationRow(row: string[], prevTitle: string): boolean {
  const cells = row.map((c) => c.trim()).filter(Boolean);
  if (!cells.length || cells.length > 6) return false;
  if (looksLikeId(cells[0] ?? '')) return false;
  if (cells.every(looksLikeMetricCell)) return true;
  if (!titleLooksLikeTopic(prevTitle)) return false;
  return cells.every((c) => looksLikeMetricCell(c) || looksLikeAuthorToken(c));
}

/**
 * Title on one row, price/rating on the next → one logical row (витрина).
 * Keeps `pending` ids aligned with surviving rows.
 */
function mergeMetricContinuations(
  rows: string[][],
  pending: string[],
): { rows: string[][]; pending: string[]; merged: number } {
  const out: string[][] = [];
  const outPending: string[] = [];
  let merged = 0;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    const prev = out[out.length - 1];
    if (prev && looksLikeTitle(prev[0] ?? '') && isTopicContinuationRow(row, prev[0] ?? '')) {
      const values = row.map((c) => c.trim()).filter(Boolean);
      for (const v of values) {
        let placed = false;
        for (let c = 1; c < Math.max(prev.length, 8); c++) {
          while (prev.length <= c) prev.push('');
          if (!String(prev[c] ?? '').trim()) {
            prev[c] = v;
            placed = true;
            break;
          }
        }
        if (!placed) prev.push(v);
      }
      merged++;
      continue;
    }
    out.push([...row]);
    outPending.push(pending[i] ?? '');
  }
  return { rows: out, pending: outPending, merged };
}

function pad(rows: string[][]): string[][] {
  const w = Math.max(0, ...rows.map((r) => r.length));
  return rows.map((r) => {
    const copy = [...r];
    while (copy.length < w) copy.push('');
    return copy;
  });
}

/** New column at index 1 for every row, so headers and numbers move together. */
function insertIdColumn(rows: string[][], ids: string[]): string[][] {
  return rows.map((row, i) => {
    const next = [...row];
    next.splice(1, 0, ids[i] ?? '');
    return next;
  });
}

/**
 * name\\nid in one cell → remember the id.
 * A later pass always inserts one new column for every row.
 */
function applySplitMultilineNames(rows: string[][]): {
  rows: string[][];
  pending: string[];
  splitName: number;
} {
  let splitName = 0;
  const pending = rows.map(() => '');
  const out = rows.map((row, i) => {
    const first = row[0] ?? '';
    const parts = first.split(/\r?\n/).map((p) => p.trim()).filter(Boolean);
    if (parts.length < 2) return [...row];
    const name = parts[0] ?? '';
    // Title / id / optional status badge on separate visual lines (§7.7 list rows).
    const idIdx = parts.slice(1).findIndex((p) => looksLikeId(p));
    if (idIdx < 0) {
      const joined = parts.slice(1).join(' ');
      if (!looksLikeId(joined)) return [...row];
      const next = [...row];
      next[0] = name;
      splitName++;
      pending[i] = joined;
      return next;
    }
    const rest = parts.slice(1);
    const idPart = rest[idIdx]!;
    const status = rest.filter((_, j) => j !== idIdx).join(' ').trim();

    const next = [...row];
    next[0] = name;
    if (status) {
      // Park status in first empty metric cell so id column can still be inserted.
      let placed = false;
      for (let c = 1; c < next.length; c++) {
        if (!String(next[c] ?? '').trim()) {
          next[c] = status;
          placed = true;
          break;
        }
      }
      if (!placed) next.push(status);
    }
    splitName++;
    pending[i] = idPart;
    return next;
  });
  return { rows: out, pending, splitName };
}

function extractDept(row: string[]): string[] {
  const first = row[0] ?? '';
  const m = first.match(DEPT_RE);
  if (!m) return row;
  const second = String(row[1] ?? '').trim();
  // Only add dept column when col1 is free — never shove metrics
  if (second) {
    const next = [...row];
    next[0] = first.replace(DEPT_RE, '').trim();
    return next;
  }
  const next = [...row];
  next[0] = first.replace(DEPT_RE, '').trim();
  while (next.length < 2) next.push('');
  next[1] = m[1] ?? '';
  return next;
}

/**
 * Turn visually broken grids into logical rows.
 * An id that does not fit beside the title becomes a new column for every row.
 */
export function normalizeRows(
  input: string[][],
  options: NormalizeOptions = {},
): NormalizeResult {
  const {
    mergeIdRows = true,
    splitMultilineName = true,
    extractDept: doDept = false,
    dropEmpty = true,
    dropAllZeroMetrics = false,
    scrubJunk = true,
    mergeMetricRows = true,
  } = options;

  let merged = 0;
  let splitName = 0;
  let scrubCleared = 0;
  let rows = input.map((r) => [...r]);
  let pending = rows.map(() => '');

  if (scrubJunk) {
    const scrubbed = scrubTableRows(rows);
    rows = scrubbed.rows;
    scrubCleared = scrubbed.cleared;
    pending = rows.map(() => '');
  }

  if (splitMultilineName) {
    const applied = applySplitMultilineNames(rows);
    rows = applied.rows;
    pending = applied.pending;
    splitName = applied.splitName;
  }

  if (mergeIdRows) {
    const out: string[][] = [];
    const outPending: string[] = [];
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]!;
      const idToken = idTokenFromRow(row);
      const looseToken = idToken ? '' : looseTokenFromRow(row);
      const token = idToken || looseToken;
      const prev = out[out.length - 1];
      const continuation =
        prev &&
        looksLikeTitle(prev[0] ?? '') &&
        nonEmptyCount(row) <= 2 &&
        !!token &&
        !(prev[1] && (looksLikeId(prev[1] ?? '') || looksLikeLooseCode(prev[1] ?? ''))) &&
        !outPending[out.length - 1];

      if (continuation && prev) {
        outPending[out.length - 1] = token;
        for (let c = 0; c < row.length; c++) {
          const v = row[c]?.trim() ?? '';
          if (!v || v === token) continue;
          while (prev.length <= c) prev.push('');
          if (!String(prev[c] ?? '').trim()) prev[c] = v;
        }
        merged++;
      } else {
        out.push([...row]);
        outPending.push(pending[i] ?? '');
      }
    }
    rows = out;
    pending = outPending;
  }

  if (mergeMetricRows) {
    const metricPass = mergeMetricContinuations(rows, pending);
    rows = metricPass.rows;
    pending = metricPass.pending;
    merged += metricPass.merged;
  }

  if (pending.some((id) => id)) {
    rows = insertIdColumn(rows, pending);
  }

  if (doDept) {
    rows = rows.map(extractDept);
  }

  if (dropEmpty) {
    rows = rows.filter((r) => r.some((c) => c.trim()));
  }

  if (dropAllZeroMetrics) {
    rows = rows.filter((r) => {
      if (r.length <= 1) return r.some((c) => c.trim());
      const metrics = r.slice(1);
      return metrics.some((c) => c.trim() && !isZeroish(c));
    });
  }

  rows = pad(rows);

  return {
    rows,
    meta: {
      inputRows: input.length,
      outputRows: rows.length,
      merged,
      splitName,
      scrubCleared,
    },
  };
}
