import { colsN } from './buildGrid';
import { looksLikeTitle, parseRuNumber } from './parseRuNumber';

/**
 * §7.7 / §7.8 — KPI / metric strip (dashboard cards).
 * Structure only: title + big number + optional label/value pairs.
 * Never encode employer or product names — fixtures stay neutral.
 */

function flatLeaves(el: Element): string[] {
  const out: string[] = [];
  const walk = (node: Node) => {
    if (node.nodeType === 3) {
      const t = (node.nodeValue || '').replace(/\s+/g, ' ').trim();
      if (t) out.push(t);
      return;
    }
    if (node.nodeType !== 1) return;
    const e = node as Element;
    const tag = e.tagName.toLowerCase();
    if (/^(script|style|noscript|svg|button|input|select|textarea)$/i.test(tag)) return;
    [...e.childNodes].forEach(walk);
  };
  walk(el);
  return out;
}

function isMetricValue(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  if (parseRuNumber(t) !== null) return true;
  if (/^-?\d+([.,]\d+)?\s*%$/.test(t)) return true;
  return false;
}

function isShortLabel(text: string): boolean {
  const t = text.trim();
  if (!t || isMetricValue(t)) return false;
  if (t.length > 40) return false;
  if (t.length >= 3 && looksLikeTitle(t) && t.length > 28 && /\s/.test(t)) return false;
  return /[A-Za-zА-Яа-я]/.test(t);
}

/**
 * One KPI block: short title, one primary number, then label/value pairs.
 * Returns a flat Excel row or null if the block does not match.
 */
export function metricBlockToRow(texts: string[]): string[] | null {
  const cells = (texts || []).map((t) => String(t || '').trim()).filter(Boolean);
  if (cells.length < 2) return null;
  const title = cells[0]!;
  if (!looksLikeTitle(title) || title.length > 48) return null;
  const main = cells[1]!;
  if (!isMetricValue(main)) return null;

  const row: string[] = [title, main];
  let i = 2;
  while (i < cells.length) {
    const a = cells[i]!;
    const b = cells[i + 1];
    if (isShortLabel(a) && b != null && isMetricValue(b)) {
      row.push(a, b);
      i += 2;
      continue;
    }
    if (isMetricValue(a)) {
      row.push(a);
      i += 1;
      continue;
    }
    if (isShortLabel(a)) {
      row.push(a);
      i += 1;
      continue;
    }
    break;
  }
  // Title + main alone looks like a product card (name + price). KPI needs a detail.
  if (row.length < 4) return null;
  return row;
}

/** True when a child looks like one KPI card / column. */
export function elementLooksLikeMetricBlock(el: Element): boolean {
  return metricBlockToRow(flatLeaves(el)) !== null;
}

/**
 * Horizontal strip of KPI blocks (flex/grid children) → one Excel row per block.
 */
export function rowsFromMetricStrip(root: Element, minBlocks = 2): string[][] | null {
  if (!root) return null;
  const kids = [...root.children].filter((c) => c instanceof Element) as Element[];
  if (kids.length < minBlocks) {
    // Nested: one wrapper with the strip inside.
    for (const child of kids) {
      const nested = rowsFromMetricStrip(child, minBlocks);
      if (nested) return nested;
    }
    return null;
  }

  // Prefer the inner strip: skip wrappers whose child already holds the KPI cards.
  for (const kid of kids) {
    const nested = [...kid.children].filter((c) => c instanceof Element) as Element[];
    if (nested.length < minBlocks) continue;
    let hits = 0;
    for (const n of nested) {
      if (metricBlockToRow(flatLeaves(n))) hits++;
    }
    if (hits >= minBlocks && hits >= nested.length * 0.6) return null;
  }

  const rows: string[][] = [];
  for (const kid of kids) {
    const row = metricBlockToRow(flatLeaves(kid));
    if (row) rows.push(row);
  }
  if (rows.length < minBlocks) return null;
  if (rows.length < kids.length * 0.6) return null;

  const width = Math.max(...rows.map((r) => r.length), 2);
  return rows.map((r) => {
    const copy = [...r];
    while (copy.length < width) copy.push('');
    return copy;
  });
}

/**
 * Search root and shallow descendants for a metric strip.
 * Prefer the strip with more KPI blocks (wrapper vs inner row).
 */
export function findMetricStrip(root: Element): string[][] | null {
  let best: string[][] | null = rowsFromMetricStrip(root, 2);
  const candidates = [
    ...root.querySelectorAll(
      'div, section, main, article, ul, [class*="card" i], [class*="metric" i], [class*="kpi" i]',
    ),
  ];
  for (const el of candidates) {
    if (!(el instanceof Element) || el === root) continue;
    const got = rowsFromMetricStrip(el, 2);
    if (!got) continue;
    if (!best || got.length > best.length) best = got;
  }
  return best;
}

/** Grid already captured but columns look like KPI stacks → reshape like card shelf. */
export function looksLikeMetricStripGrid(rows: string[][]): boolean {
  if (!rows.length) return false;
  const cols = colsN(rows);
  if (cols < 2 || rows.length < 2) return false;
  let good = 0;
  for (let c = 0; c < cols; c++) {
    const cells = rows.map((r) => String(r[c] ?? '').trim()).filter(Boolean);
    if (metricBlockToRow(cells)) good++;
  }
  return good >= 2 && good >= Math.ceil(cols * 0.5);
}

export function reshapeMetricStripGrid(rows: string[][]): string[][] {
  const cols = colsN(rows);
  const out: string[][] = [];
  for (let c = 0; c < cols; c++) {
    const cells = rows.map((r) => String(r[c] ?? '').trim()).filter(Boolean);
    const row = metricBlockToRow(cells);
    if (row) out.push(row);
  }
  if (!out.length) return rows;
  const width = Math.max(...out.map((r) => r.length), 2);
  return out.map((r) => {
    const copy = [...r];
    while (copy.length < width) copy.push('');
    return copy;
  });
}

export function maybeReshapeMetricStrip(rows: string[][]): {
  rows: string[][];
  reshaped: boolean;
} {
  if (!looksLikeMetricStripGrid(rows)) return { rows, reshaped: false };
  return { rows: reshapeMetricStripGrid(rows), reshaped: true };
}
