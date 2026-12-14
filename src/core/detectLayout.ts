import { buildGrid, colsN } from './buildGrid';
import { rowsFromGallery } from './galleryRows';
import { findMetricStrip, rowsFromMetricStrip } from './metricStrip';
import { looksLikeTitle, parseRuNumber } from './parseRuNumber';
import { gridIsSmashedShelf, looksLikeHeaderRow, looksLikeRecordId, shapeSummarySheet } from './recordGrid';
import { isNavChromeRoot, shouldSkipNavCapture } from './pageNavChrome';
import {
  analyzeDocumentForms,
  detectPageFormFromGrid,
  getPageForm,
  mergeFormHint,
  pageFormFromDomKind,
  preferMainContent,
  type PageFormId,
} from './pageForm';
import { shouldSkipPrintCapture } from './printChrome';
import { rowsFromTableWithSpans, tableHasSpans } from './tableSpans';
import type { Fragment } from './types';

export type GridForm = 'card-shelf' | 'catalog' | 'topic-list' | 'plain-table' | 'unknown';

export type LayoutHint = {
  form: GridForm;
  /** One plain Russian sentence for the status line; empty if nothing useful. */
  hint: string;
};

export type DomLayoutKind =
  | 'html-table'
  | 'css-grid'
  | 'flex-table'
  | 'aria-grid'
  | 'visual-columns'
  | 'repeated-rows'
  | 'metric-strip'
  | 'gallery'
  | 'unknown';

export type DomLayoutResult = {
  kind: DomLayoutKind;
  /** 0…1 — how sure we are the grid matches the screen. */
  confidence: number;
  rows: string[][];
  hint: string;
  /** §7.8 catalog form for status / mode hints. */
  pageForm?: PageFormId;
  /** Optional photo URLs aligned with data rows (gallery / cards). */
  photos?: (string | null)[];
  /** Label/value block that sat above the grid. Not mixed into the columns. */
  summary?: string[][] | null;
};

/** Map §7.8 catalog id → legacy GridForm (captureModes / older callers). */
function gridFormFromPageForm(id: PageFormId): GridForm {
  if (id === 'card-shelf' || id === 'metric-strip') return 'card-shelf';
  if (id === 'catalog') return 'catalog';
  if (id === 'topic-list') return 'topic-list';
  if (id === 'html-table' || id === 'div-table') return 'plain-table';
  return 'unknown';
}

/**
 * Guess the shape of an already-captured grid (not the live DOM).
 * Used for status hints and auto modes — never invents site names.
 * Delegates to §7.8 catalog (`detectPageFormFromGrid`).
 */
export function detectGridForm(rows: string[][]): LayoutHint {
  if (!rows.length) return { form: 'unknown', hint: '' };
  const pageForm = detectPageFormFromGrid(rows);
  const entry = getPageForm(pageForm);
  return {
    form: gridFormFromPageForm(pageForm),
    hint: entry.hint,
  };
}

const CHROME =
  /^(script|style|noscript|svg|template|button|input|select|textarea|iframe|canvas|video|audio)$/i;

const flatText = (el: Element): string =>
  (el.textContent || '').replace(/\s+/g, ' ').trim();

const padRows = (rows: string[][]): string[][] => {
  const width = Math.max(0, ...rows.map((r) => r.length));
  return rows.map((r) => {
    const next = [...r];
    while (next.length < width) next.push('');
    return next;
  });
};

/** Leaf elements with their own visible text (for on-screen column detection). */
export function leafTextElements(root: Element): Element[] {
  const out: Element[] = [];
  const visit = (el: Element) => {
    if (CHROME.test(el.tagName)) return;
    if (el.closest('[data-ch],[data-tp],[data-tx],[data-ch-textdoc]')) return;
    const kids = [...el.children].filter((c) => c.nodeType === 1) as Element[];
    if (!kids.length) {
      if (flatText(el)) out.push(el);
      return;
    }
    kids.forEach(visit);
  };
  visit(root);
  return out;
}

/** Text pieces with screen boxes — document / viewport coords from getBoundingClientRect. */
export function fragmentsFromElement(root: Element): Fragment[] {
  const out: Fragment[] = [];
  for (const el of leafTextElements(root)) {
    const t = flatText(el);
    if (!t) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) continue;
    out.push({
      t,
      x1: r.left,
      x2: r.right,
      y: (r.top + r.bottom) / 2,
      h: Math.max(1, r.height),
    });
  }
  return out;
}

/**
 * One block in the DOM, but children paint as several columns on screen
 * (typical «один TD → много колонок»).
 */
export function hasVisualColumnSplit(el: Element, minCols = 3): boolean {
  const frags = fragmentsFromElement(el);
  if (frags.length < minCols) return false;
  const grid = buildGrid(frags);
  const visualCols = colsN(grid);
  if (visualCols < minCols) return false;

  const structuralCols = (() => {
    if (el instanceof HTMLTableElement) {
      return Math.max(0, ...[...el.rows].map((row) => row.cells.length));
    }
    if (el instanceof HTMLTableCellElement) return 1;
    const kids = [...el.children].filter((c) => !CHROME.test(c.tagName));
    if (kids.length <= 1) return 1;
    return 1;
  })();

  return visualCols > structuralCols && visualCols >= minCols;
}

/** Classic HTML table cells → flat text rows (expands colspan/rowspan). */
export function rowsFromTableCells(table: HTMLTableElement): string[][] {
  if (tableHasSpans(table)) {
    return rowsFromTableWithSpans(table).rows;
  }
  return padRows(
    [...table.rows]
      .map((row) => [...row.cells].map((cell) => flatText(cell)))
      .filter((row) => row.some((c) => c)),
  );
}

/**
 * Read a real `<table>`. If the markup is one/few columns but the screen
 * shows many (spans/divs inside a cell), rebuild from on-screen positions.
 */
export function rowsFromHtmlTable(table: HTMLTableElement): {
  rows: string[][];
  usedVisual: boolean;
  expandedSpans?: boolean;
} {
  const spanned = tableHasSpans(table) ? rowsFromTableWithSpans(table) : null;
  const classic = spanned ? spanned.rows : rowsFromTableCells(table);
  const classicCols = colsN(classic);
  if (classicCols >= 3 && classic.length >= 2 && !hasVisualColumnSplit(table, classicCols + 1)) {
    return { rows: classic, usedVisual: false, expandedSpans: !!spanned?.expanded };
  }
  if (hasVisualColumnSplit(table, 3) || (classicCols <= 2 && fragmentsFromElement(table).length >= 6)) {
    const spatial = buildGrid(fragmentsFromElement(table));
    if (colsN(spatial) > classicCols && spatial.length >= 1) {
      return { rows: spatial, usedVisual: true, expandedSpans: false };
    }
  }
  return { rows: classic, usedVisual: false, expandedSpans: !!spanned?.expanded };
}

const rowSignature = (el: Element): string => {
  const classes = [...el.classList]
    .filter((c) => !/^(is-|active|selected|current|checked|hover)/i.test(c))
    .sort()
    .join('.');
  return `${el.tagName}.${classes}`;
};

/** Count CSS grid columns from computed style (or inline style as fallback). */
export function cssGridColumnCount(el: Element): number {
  const view = el.ownerDocument?.defaultView;
  let tpl = '';
  let display = '';
  if (view) {
    try {
      const style = view.getComputedStyle(el);
      display = style.display || '';
      tpl = style.gridTemplateColumns || '';
    } catch {
      /* jsdom / detached */
    }
  }
  if (!display.includes('grid') && !/display\s*:\s*grid/i.test(el.getAttribute('style') || '')) {
    return 0;
  }
  if (!tpl || tpl === 'none') {
    const inline = /grid-template-columns\s*:\s*([^;]+)/i.exec(el.getAttribute('style') || '');
    tpl = inline?.[1]?.trim() || '';
  }
  if (!tpl || tpl === 'none') return 0;
  const repeat = /repeat\(\s*(\d+)\s*,/i.exec(tpl);
  if (repeat) return Math.max(0, Number(repeat[1]));
  // "100px 1fr 1fr" or "minmax(0,1fr) minmax(0,1fr)"
  const parts = tpl
    .replace(/minmax\([^)]+\)/gi, 'x')
    .replace(/repeat\([^)]+\)/gi, 'x')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  return parts.length >= 2 ? parts.length : 0;
}

/**
 * CSS Grid container: children laid out left→right, top→bottom in N columns.
 * Works for «таблица из div» without a real &lt;table&gt;.
 */
export function rowsFromCssGrid(el: Element, minRows = 2): string[][] | null {
  const cols = cssGridColumnCount(el);
  if (cols < 2) return null;
  const kids = [...el.children].filter((c) => c instanceof Element && !CHROME.test(c.tagName)) as Element[];
  if (kids.length < cols * minRows) return null;
  const rows: string[][] = [];
  for (let i = 0; i + cols <= kids.length; i += cols) {
    const slice = kids.slice(i, i + cols);
    rows.push(slice.map((cell) => flatText(cell) || leafTextElements(cell).map(flatText).filter(Boolean).join(' ')));
  }
  if (rows.length < minRows) return null;
  if (!rows.some((r) => r.some((c) => c))) return null;
  const padded = padRows(rows);
  if (gridIsSmashedShelf(padded)) return null;
  return padded;
}

function isFlexDisplay(el: Element): boolean {
  const inline = el.getAttribute('style') || '';
  if (/display\s*:\s*flex/i.test(inline)) return true;
  try {
    const d = el.ownerDocument?.defaultView?.getComputedStyle(el)?.display || '';
    return d.includes('flex');
  } catch {
    return false;
  }
}

function cellText(el: Element): string {
  return flatText(el) || leafTextElements(el).map(flatText).filter(Boolean).join(' ');
}

/**
 * Flex «таблица из рядов»: каждый прямой ребёнок — display:flex с несколькими ячейками.
 * Типичный кейс «на экране таблица, в коде только flex-ряды».
 */
export function rowsFromFlexTable(el: Element, minRows = 2): string[][] | null {
  const kids = [...el.children].filter((c) => c instanceof Element && !CHROME.test(c.tagName)) as Element[];
  if (kids.length < minRows) return null;

  const flexRows = kids.filter(isFlexDisplay);
  if (flexRows.length < minRows) return null;
  if (flexRows.length / kids.length < 0.7) return null;

  const rows: string[][] = [];
  for (const row of flexRows) {
    const cells = [...row.children].filter((c) => c instanceof Element && !CHROME.test(c.tagName)) as Element[];
    if (cells.length < 2) {
      const leaves = leafTextElements(row).map(flatText).filter(Boolean);
      if (leaves.length >= 2) rows.push(leaves);
      continue;
    }
    rows.push(cells.map(cellText));
  }
  if (rows.length < minRows) return null;
  const widths = rows.map((r) => r.length);
  const mid = [...widths].sort((a, b) => a - b)[Math.floor(widths.length / 2)] || 0;
  if (mid < 2 || mid > 40) return null;
  const consistent = widths.filter((w) => Math.abs(w - mid) <= 1).length / widths.length;
  if (consistent < 0.6) return null;
  if (!rows.some((r) => r.some((c) => c))) return null;
  const padded = padRows(rows);
  if (gridIsSmashedShelf(padded)) return null;
  return padded;
}

/**
 * One flex/wrap container used like a CSS grid (flat children in column order).
 */
export function rowsFromFlexWrapGrid(el: Element, minRows = 2): string[][] | null {
  if (!isFlexDisplay(el)) return null;
  const inline = el.getAttribute('style') || '';
  let wrap = /flex-wrap\s*:\s*wrap/i.test(inline);
  try {
    const style = el.ownerDocument?.defaultView?.getComputedStyle(el);
    if (style?.flexWrap === 'wrap' || style?.flexWrap === 'wrap-reverse') wrap = true;
  } catch {
    /* jsdom */
  }
  if (!wrap) return null;

  const kids = [...el.children].filter((c) => c instanceof Element && !CHROME.test(c.tagName)) as Element[];
  if (kids.length < 4) return null;

  // Infer column count from first-row Y band via getBoundingClientRect when available.
  const tops = kids.map((c) => {
    try {
      return c.getBoundingClientRect().top;
    } catch {
      return 0;
    }
  });
  const firstTop = tops[0] ?? 0;
  let cols = 0;
  for (let i = 0; i < tops.length; i++) {
    if (Math.abs((tops[i] ?? 0) - firstTop) <= 8) cols++;
    else break;
  }
  if (cols < 2) {
    // Fallback: square-ish guess from child count
    cols = Math.round(Math.sqrt(kids.length));
    if (cols < 2 || kids.length % cols !== 0) return null;
  }
  if (kids.length < cols * minRows) return null;

  const rows: string[][] = [];
  for (let i = 0; i + cols <= kids.length; i += cols) {
    rows.push(kids.slice(i, i + cols).map(cellText));
  }
  if (rows.length < minRows) return null;
  const padded = padRows(rows);
  if (gridIsSmashedShelf(padded)) return null;
  return padded;
}

function withPageForm(
  kind: DomLayoutKind,
  confidence: number,
  rows: string[][],
  hint: string,
): DomLayoutResult {
  const pageForm = pageFormFromDomKind(kind, rows);
  const catalogHint = getPageForm(pageForm).hint;
  return {
    kind,
    confidence,
    rows,
    hint: hint || catalogHint,
    pageForm,
  };
}

/** ARIA grid / table roles → rows of cells. */
export function rowsFromAriaGrid(root: Element): string[][] | null {
  const role = (root.getAttribute('role') || '').toLowerCase();
  const gridRoot =
    role === 'grid' || role === 'table' || role === 'treegrid'
      ? root
      : root.querySelector('[role="grid"], [role="table"], [role="treegrid"]');
  if (!gridRoot) return null;
  const rowEls = [...gridRoot.querySelectorAll('[role="row"]')].filter(
    (row) => row.closest('[role="grid"], [role="table"], [role="treegrid"]') === gridRoot,
  );
  if (rowEls.length < 2) return null;
  const rows = rowEls
    .map((row) =>
      [...row.querySelectorAll('[role="gridcell"], [role="columnheader"], [role="rowheader"], [role="cell"]')]
        .filter((cell) => cell.parentElement?.closest('[role="row"]') === row)
        .map(flatText),
    )
    .filter((r) => r.length);
  if (rows.length < 2 || colsN(rows) < 2) return null;
  return padRows(rows);
}

/** Repeated sibling blocks (div-rows / cards) → one row per block, leaves as cells. */
export function rowsFromRepeatedChildren(parent: Element, minRows = 3): string[][] | null {
  const groups = new Map<string, Element[]>();
  [...parent.children].forEach((child) => {
    if (!(child instanceof Element) || CHROME.test(child.tagName)) return;
    if (child.querySelector('table')) return;
    const key = rowSignature(child);
    const list = groups.get(key) || [];
    list.push(child);
    groups.set(key, list);
  });
  let best: Element[] | null = null;
  for (const list of groups.values()) {
    if (list.length < minRows) continue;
    if (!best || list.length > best.length) best = list;
  }
  if (!best) return null;
  const rows = best.map((row) => leafTextElements(row).map(flatText).filter(Boolean)).filter((r) => r.length);
  if (rows.length < minRows) return null;
  const widths = rows.map((r) => r.length);
  const mid = [...widths].sort((a, b) => a - b)[Math.floor(widths.length / 2)] || 0;
  if (mid < 2 || mid > 60) return null;
  const consistent = widths.filter((w) => Math.abs(w - mid) <= 1).length / widths.length;
  if (consistent < 0.6) return null;
  return padRows(rows);
}

function elementChildren(el: Element): Element[] {
  return [...el.children].filter((child) => child instanceof Element && !CHROME.test(child.tagName)) as Element[];
}

/** Keep a name and a code on separate lines when a cell has stacked blocks. */
export function cellBlockText(el: Element): string {
  const kids = elementChildren(el);
  if (kids.length >= 2 && kids.length <= 6) {
    const lines = kids.map((kid) => flatText(kid)).filter(Boolean);
    if (lines.length >= 2) return lines.join('\n');
  }
  return flatText(el);
}

function cellIsMush(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  if (t.length > 180) return true;
  // "1 000" is one amount. Two amounts in one cell means the row was glued together.
  if (parseRuNumber(t) !== null) return false;
  const nums = t.split(/\s+/).filter((word) => parseRuNumber(word) !== null);
  return nums.length >= 2;
}

function looksLikeBareCardRows(rows: string[][]): boolean {
  if (rows.length < 3 || colsN(rows) > 4) return false;
  if (looksLikeHeaderRow(rows[0] || [], rows.slice(1))) return false;
  const titles = rows.filter((row) => looksLikeTitle(String(row[0] ?? ''))).length;
  return titles >= Math.ceil(rows.length * 0.6);
}

/**
 * Repeated row elements whose children are the columns.
 * Stops a whole record from collapsing into one cell.
 */
export function rowsFromRowBlocks(parent: Element, minRows = 3): string[][] | null {
  if (!parent || parent.closest('table, [data-ch], [data-tp], [data-tx]')) return null;
  const kids = elementChildren(parent);
  if (kids.length < minRows) return null;
  const rows = kids
    .map((row) => {
      let cells = elementChildren(row);
      if (cells.length === 1 && elementChildren(cells[0]!).length >= 2) {
        cells = elementChildren(cells[0]!);
      }
      if (cells.length >= 2) return cells.map((cell) => cellBlockText(cell));
      const only = cellBlockText(row);
      return only ? [only] : [];
    })
    .filter((row) => row.some((cell) => cell.trim()));
  if (rows.length < minRows) return null;
  const wide = rows.filter((row) => row.map((cell) => cell.trim()).filter(Boolean).length >= 2);
  if (wide.length < minRows) return null;
  const widths = wide.map((row) => row.length);
  const mid = [...widths].sort((a, b) => a - b)[Math.floor(widths.length / 2)] || 0;
  if (mid < 3 || mid > 40) return null;
  const consistent = widths.filter((width) => Math.abs(width - mid) <= 1).length / widths.length;
  if (consistent < 0.6) return null;
  const padded = padRows(rows);
  let mush = 0;
  let total = 0;
  for (const row of padded) {
    for (const cell of row) {
      if (!String(cell).trim()) continue;
      total += 1;
      if (cellIsMush(cell)) mush += 1;
    }
  }
  const mushRows = padded.filter((row) => row.some((cell) => cellIsMush(cell))).length;
  if (mushRows >= 2 || (total > 0 && mush / total >= 0.2)) return null;
  const numericRows = padded.filter((row) => row.some((cell) => parseRuNumber(cell) !== null)).length;
  if (numericRows < Math.max(2, Math.floor(padded.length * 0.3))) return null;
  return padded;
}

function cardLines(el: Element): string[] {
  const kids = elementChildren(el);
  if (kids.length >= 2) {
    const lines = kids.map((kid) => flatText(kid)).filter(Boolean);
    if (lines.length >= 2) return lines;
  }
  return flatText(el)
    .split(/\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function looksLikeRecordCard(el: Element): boolean {
  const lines = cardLines(el);
  if (lines.length < 2 || lines.length > 8) return false;
  const id = lines.find((line) => looksLikeRecordId(line, true));
  const title = lines.find((line) => line !== id && looksLikeTitle(line));
  if (!title || !id) return false;
  const nums = lines.filter((line) => parseRuNumber(line) !== null).length;
  return nums <= 2;
}

/** Cards under section headings → ID, name, section. One card, one row. */
export function rowsFromCardGroups(parent: Element): string[][] | null {
  if (!parent || parent.closest('table, [data-ch], [data-tp], [data-tx]')) return null;
  const kids = elementChildren(parent);
  if (kids.length < 4) return null;
  const cards = kids.filter((kid) => looksLikeRecordCard(kid));
  if (cards.length < 4 || cards.length / kids.length < 0.45) return null;
  let section = '';
  const body: string[][] = [];
  for (const kid of kids) {
    if (!looksLikeRecordCard(kid)) {
      const text = flatText(kid);
      if (text && text.length <= 80 && looksLikeTitle(text) && !looksLikeRecordId(text, true)) {
        section = text;
      }
      continue;
    }
    const lines = cardLines(kid);
    const id = lines.find((line) => looksLikeRecordId(line, true)) || '';
    const name = lines.find((line) => line !== id && looksLikeTitle(line)) || '';
    const extra = lines.filter((line) => line !== id && line !== name).join(' ').trim();
    body.push([id, extra ? `${name} · ${extra}` : name, section]);
  }
  if (body.length < 4) return null;
  const hasSection = body.some((row) => row[2]);
  const header = hasSection ? ['ID', 'Название', 'Раздел'] : ['ID', 'Название'];
  const data = hasSection ? body : body.map((row) => row.slice(0, 2));
  return padRows([header, ...data]);
}

/** Direct children that are label + value, including a number. */
export function rowsFromLabelValuePanel(el: Element): string[][] | null {
  if (!el || el.closest('table, [data-ch], [data-tp], [data-tx]')) return null;
  const kids = elementChildren(el);
  if (kids.length < 2 || kids.length > 24) return null;
  const pairs: string[][] = [];
  for (const kid of kids) {
    const cells = elementChildren(kid);
    if (cells.length >= 2) {
      const label = flatText(cells[0]!);
      const value = flatText(cells[1]!);
      if (label && value && parseRuNumber(label) === null) pairs.push([label, value]);
      continue;
    }
    const lines = cardLines(kid);
    if (lines.length === 2 && parseRuNumber(lines[0]!) === null) pairs.push([lines[0]!, lines[1]!]);
  }
  if (pairs.length < 2 || pairs.length < kids.length * 0.6) return null;
  return pairs;
}

function hasOwnTableReader(el: Element): boolean {
  if (el.closest('[role="grid"], [role="table"], [role="treegrid"]')) return true;
  const roleRow = [...el.querySelectorAll('[role="row"]')].some(
    (row) => row.parentElement === el || row.parentElement?.parentElement === el,
  );
  if (roleRow) return true;
  try {
    if (rowsFromFlexTable(el) || rowsFromFlexWrapGrid(el) || rowsFromCssGrid(el)) return true;
  } catch {
    /* ignore */
  }
  return false;
}

function bestStructure(
  root: Element,
  read: (el: Element) => string[][] | null,
): { el: Element; rows: string[][] } | null {
  let best: { el: Element; rows: string[][] } | null = null;
  const nodes = [root, ...root.querySelectorAll('div, section, main, ul, ol')];
  for (const el of nodes) {
    if (!(el instanceof Element)) continue;
    if (shouldSkipNavCapture(el) || shouldSkipPrintCapture(el)) continue;
    if (hasOwnTableReader(el)) continue;
    const rows = read(el);
    if (!rows || rows.length < 2) continue;
    if (looksLikeBareCardRows(rows)) continue;
    const cells = rows.length * Math.max(1, colsN(rows));
    if (!best || cells > best.rows.length * Math.max(1, colsN(best.rows))) best = { el, rows };
  }
  return best;
}

function collectSummary(root: Element, winner: Element | null): string[][] | null {
  const blocks: string[][] = [];
  const used: Element[] = [];
  const nodes = [...root.querySelectorAll('div, section, aside, ul')];
  for (const el of nodes) {
    if (!(el instanceof Element)) continue;
    if (shouldSkipNavCapture(el) || shouldSkipPrintCapture(el)) continue;
    if (winner && (el === winner || winner.contains(el) || el.contains(winner))) continue;
    if (used.some((panel) => panel.contains(el))) continue;
    const pairs = rowsFromLabelValuePanel(el);
    const metric = pairs ? null : rowsFromMetricStrip(el, 2);
    const sheet = shapeSummarySheet(pairs || metric || []);
    if (!sheet) continue;
    blocks.push(...sheet);
    used.push(el);
  }
  return shapeSummarySheet(blocks);
}

function withSummary(result: DomLayoutResult, root: Element, winner: Element | null): DomLayoutResult {
  const summary = collectSummary(root, winner);
  if (!summary) return result;
  return { ...result, summary };
}

/**
 * Structural analyzer: look at the DOM (and on-screen boxes), not only OCR.
 * Prefers real tables / ARIA / CSS grid / flex rows, then repeated blocks, then visual columns.
 */
export function analyzeDomLayout(root: Element): DomLayoutResult {
  // §8.7 mixed page: do not treat the left menu / sidebar as the showcase.
  if (isNavChromeRoot(root)) {
    return { kind: 'unknown', confidence: 0, rows: [], hint: '', pageForm: 'unknown' };
  }
  // §8.7: print-only / «версия для печати» is not the on-screen table.
  if (shouldSkipPrintCapture(root)) {
    return { kind: 'unknown', confidence: 0, rows: [], hint: '', pageForm: 'unknown' };
  }

  const table =
    root instanceof HTMLTableElement
      ? root
      : (root.querySelector('table') as HTMLTableElement | null);

  let htmlPick: { el: Element; result: DomLayoutResult } | null = null;
  if (table && (root === table || root.contains(table))) {
    const { rows, usedVisual } = rowsFromHtmlTable(table);
    if (rows.length >= 1 && colsN(rows) >= 2) {
      htmlPick = {
        el: table,
        result: usedVisual
          ? withPageForm(
              'visual-columns',
              0.9,
              rows,
              'В коде мало колонок, на экране больше — собрали по расположению',
            )
          : withPageForm('html-table', 0.95, rows, ''),
      };
    }
  }

  const block = bestStructure(root, (el) => rowsFromRowBlocks(el));
  const cards = bestStructure(root, (el) => rowsFromCardGroups(el));
  const htmlCells = htmlPick ? htmlPick.result.rows.length * Math.max(1, colsN(htmlPick.result.rows)) : 0;
  const blockCells = block ? block.rows.length * Math.max(1, colsN(block.rows)) : 0;
  const cardCells = cards ? cards.rows.length * Math.max(1, colsN(cards.rows)) : 0;

  if (block && blockCells >= 12 && blockCells > htmlCells && blockCells >= cardCells) {
    return withSummary(
      withPageForm(
        'flex-table',
        0.9,
        block.rows,
        'Собрали по строкам: ячейки не склеены в одну строку',
      ),
      root,
      block.el,
    );
  }
  if (cards && cardCells >= 8 && cardCells > htmlCells) {
    return withSummary(
      withPageForm(
        'repeated-rows',
        0.86,
        cards.rows,
        'Каждая карточка — строка: сначала ID, потом название',
      ),
      root,
      cards.el,
    );
  }
  if (htmlPick) return withSummary(htmlPick.result, root, htmlPick.el);

  const aria = rowsFromAriaGrid(root);
  if (aria) {
    return withPageForm('aria-grid', 0.9, aria, 'Собрали по ролям таблицы на странице');
  }

  const cssSelf = rowsFromCssGrid(root);
  if (cssSelf) {
    return withPageForm('css-grid', 0.88, cssSelf, 'Похоже на таблицу из блоков (CSS Grid)');
  }
  const cssChild = [...root.querySelectorAll('div, section, main, ul')].find(
    (el) => !shouldSkipNavCapture(el) && !shouldSkipPrintCapture(el) && rowsFromCssGrid(el),
  );
  if (cssChild) {
    const rows = rowsFromCssGrid(cssChild)!;
    return withPageForm('css-grid', 0.85, rows, 'Похоже на таблицу из блоков (CSS Grid)');
  }

  // KPI / metric cards before generic flex table — otherwise mushy columns (§7.7).
  if (!shouldSkipNavCapture(root)) {
    const metrics = findMetricStrip(root);
    if (metrics && metrics.length >= 2) {
      return withPageForm(
        'metric-strip',
        0.87,
        metrics,
        'Похоже на карточки показателей — одна карточка = одна строка Excel',
      );
    }
  }

  const flexSelf = rowsFromFlexTable(root) || rowsFromFlexWrapGrid(root);
  if (flexSelf) {
    return withPageForm('flex-table', 0.86, flexSelf, 'Похоже на таблицу из блоков (Flex)');
  }
  const flexChild = [...root.querySelectorAll('div, section, main, ul')].find(
    (el) =>
      !shouldSkipNavCapture(el) &&
      !shouldSkipPrintCapture(el) &&
      (rowsFromFlexTable(el) || rowsFromFlexWrapGrid(el)),
  );
  if (flexChild) {
    const rows = rowsFromFlexTable(flexChild) || rowsFromFlexWrapGrid(flexChild)!;
    return withPageForm('flex-table', 0.84, rows, 'Похоже на таблицу из блоков (Flex)');
  }

  // Gallery before repeated-rows: figures share a signature but need Подпись+Фото (§7.8).
  if (!shouldSkipNavCapture(root)) {
    const gallery = rowsFromGallery(root);
    if (gallery) {
      return {
        ...withPageForm(
          'gallery',
          0.82,
          gallery.rows,
          'Похоже на галерею — строки по картинкам или подписям',
        ),
        photos: gallery.photos,
        pageForm: 'gallery',
      };
    }
    const galleryChild = [...root.querySelectorAll('div, section, main, ul, .gallery')].find(
      (el) => !shouldSkipNavCapture(el) && !shouldSkipPrintCapture(el) && rowsFromGallery(el),
    );
    if (galleryChild) {
      const got = rowsFromGallery(galleryChild)!;
      return {
        ...withPageForm(
          'gallery',
          0.8,
          got.rows,
          'Похоже на галерею — строки по картинкам или подписям',
        ),
        photos: got.photos,
        pageForm: 'gallery',
      };
    }
  }

  // Prefer repeated siblings (cards / list rows) before a flat spatial grid —
  // a shelf of cards looks like many columns on screen but each card is one record.
  if (!shouldSkipNavCapture(root)) {
    const repeated = rowsFromRepeatedChildren(root);
    if (repeated) {
      return withPageForm(
        'repeated-rows',
        0.8,
        repeated,
        'Похоже на повторяющиеся блоки — один товар или строка = одна запись',
      );
    }
  }

  if (hasVisualColumnSplit(root, 3)) {
    const rows = buildGrid(fragmentsFromElement(root));
    if (rows.length && colsN(rows) >= 3) {
      return withPageForm(
        'visual-columns',
        0.85,
        rows,
        'В коде мало колонок, на экране больше — собрали по расположению',
      );
    }
  }

  const frags = fragmentsFromElement(root);
  if (frags.length >= 4) {
    const rows = buildGrid(frags);
    if (rows.length >= 2 && colsN(rows) >= 2) {
      return withPageForm('visual-columns', 0.55, rows, 'Собрали сетку по расположению текста на экране');
    }
  }

  return { kind: 'unknown', confidence: 0, rows: [], hint: '', pageForm: 'unknown' };
}

/** Short status for the tool panel after a capture. */
export function formatCaptureStatus(
  rows: string[][],
  extra = '',
  scrubbed = 0,
  pageForm?: PageFormId | null,
): string {
  const n = rows.length;
  const m = colsN(rows);
  const form = detectGridForm(rows);
  const catalogHint = pageForm ? getPageForm(pageForm).hint : '';
  const bits = [`В таблице: ${n} строк, ${m} столбцов`];
  if (scrubbed > 0) bits.push(`убрано ${scrubbed} лишних строк`);
  if (form.hint) bits.push(form.hint);
  else if (catalogHint) bits.push(catalogHint);
  if (extra) bits.push(extra);
  return bits.join('. ');
}

function scoreCaptureCandidate(el: Element, result: DomLayoutResult, main: Element): number {
  const cells = result.rows.length * Math.max(1, colsN(result.rows));
  let score = result.confidence * 1000 + cells;
  // Prefer blocks inside main/content on mixed pages (§7.8).
  if (main.contains(el) || el === main || main.contains(el.parentElement || el)) score += 80;
  if (el.closest('main, [role="main"], #content, .content')) score += 40;
  // Tiny leftover tables in footers lose to real grids.
  if (result.rows.length < 2) score -= 50;
  return score;
}

/**
 * Best DOM capture inside a screen region (document coordinates).
 * Returns null when nothing confident enough — caller falls back to spatial text.
 * Whole-page (region=null): prefers main/content and warns when the page is mixed (§7.8).
 */
export function captureDomInRegion(
  doc: Document,
  region: { x1: number; y1: number; x2: number; y2: number } | null,
  minConfidence = 0.75,
): DomLayoutResult | null {
  const hits = (el: Element) => {
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return false;
    if (!region) return true;
    const sx = doc.defaultView?.scrollX ?? 0;
    const sy = doc.defaultView?.scrollY ?? 0;
    const left = r.left + sx;
    const right = r.right + sx;
    const top = r.top + sy;
    const bottom = r.bottom + sy;
    return !(right < region.x1 || left > region.x2 || bottom < region.y1 || top > region.y2);
  };

  const main = preferMainContent(doc);
  const pageScan = region ? null : analyzeDocumentForms(doc);

  const candidates: Element[] = [];
  let skippedNav = false;
  let skippedPrint = false;
  doc.querySelectorAll('table, [role="grid"], [role="table"]').forEach((el) => {
    if (!hits(el)) return;
    if (shouldSkipNavCapture(el)) {
      skippedNav = true;
      return;
    }
    if (shouldSkipPrintCapture(el)) {
      skippedPrint = true;
      return;
    }
    candidates.push(el);
  });
  doc.querySelectorAll('div, section, main, ul').forEach((el) => {
    if (!hits(el)) return;
    if (shouldSkipNavCapture(el)) {
      skippedNav = true;
      return;
    }
    if (shouldSkipPrintCapture(el)) {
      skippedPrint = true;
      return;
    }
    if (cssGridColumnCount(el) >= 2) {
      candidates.push(el);
      return;
    }
    // Flex «таблица из рядов» / wrap-grid — same priority band as CSS Grid (§7.9).
    if (rowsFromFlexTable(el) || rowsFromFlexWrapGrid(el)) candidates.push(el);
    else if (rowsFromGallery(el)) candidates.push(el);
  });

  let best: DomLayoutResult | null = null;
  let bestScore = -1;
  for (const el of candidates) {
    const result = analyzeDomLayout(el);
    if (result.confidence < minConfidence || !result.rows.length) continue;
    const score = scoreCaptureCandidate(el, result, main);
    if (!best || score > bestScore) {
      best = result;
      bestScore = score;
    }
  }
  if (best) {
    const notes = [
      skippedNav ? 'меню / боковую колонку не брали' : '',
      skippedPrint ? 'версию для печати не брали — сняли экран' : '',
    ].filter(Boolean);
    let hint = best.hint || '';
    if (notes.length) {
      hint = hint ? `${hint}. ${notes.join('. ')}` : notes.join('. ');
    }
    if (pageScan?.isMixed) {
      hint = mergeFormHint(hint, pageScan);
      best = { ...best, hint, pageForm: 'mixed' };
    } else if (hint !== best.hint) {
      best = { ...best, hint };
    }
  }
  return best;
}
