/**
 * Drop a sticky/cloned header row that repeats the real table header (§8.7).
 */

const norm = (row: string[]): string =>
  row
    .map((c) => String(c ?? '').trim().replace(/\s+/g, ' ').toLowerCase())
    .join('\t');

const looksLikeHeaderLabels = (row: string[]): boolean => {
  const filled = row.map((c) => String(c).trim()).filter(Boolean);
  if (filled.length < 2) return false;
  const nums = filled.filter((c) => /^\d+([.,]\d+)?$/.test(c.replace(/\s/g, ''))).length;
  if (nums >= Math.ceil(filled.length / 2)) return false;
  return filled.every((c) => c.length <= 40);
};

/**
 * Remove consecutive duplicate of the first header-like row (sticky clone).
 * Also drops a second identical header block right under the first.
 */
export function dropStickyHeaderDupes(rows: string[][]): { rows: string[][]; removed: number } {
  if (rows.length < 3) return { rows: rows.map((r) => [...r]), removed: 0 };
  const out: string[][] = [];
  let removed = 0;
  const head = norm(rows[0]!);
  const headIsHeader = looksLikeHeaderLabels(rows[0]!) && !!head;

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!;
    if (i > 0 && headIsHeader && norm(row) === head) {
      // Same as header again — sticky clone or repeated thead.
      removed++;
      continue;
    }
    if (
      i > 0 &&
      out.length >= 1 &&
      looksLikeHeaderLabels(out[out.length - 1]!) &&
      looksLikeHeaderLabels(row) &&
      norm(out[out.length - 1]!) === norm(row)
    ) {
      removed++;
      continue;
    }
    out.push([...row]);
  }
  return { rows: out, removed };
}

/**
 * True when a TR looks like a sticky clone (fixed/sticky position + same text as thead).
 */
export function isStickyHeaderRow(tr: HTMLTableRowElement, headerText: string): boolean {
  if (!headerText) return false;
  const view = tr.ownerDocument?.defaultView;
  let pos = '';
  try {
    pos = view?.getComputedStyle(tr).position || '';
  } catch {
    pos = '';
  }
  if (!pos) {
    const style = tr.getAttribute('style') || '';
    const m = /position\s*:\s*([^;]+)/i.exec(style);
    pos = m?.[1]?.trim() || '';
  }
  if (!/(sticky|fixed)/i.test(pos) && !/sticky|fixed/i.test(tr.className || '')) return false;
  const text = [...tr.cells]
    .map((c) => (c.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase())
    .join('\t');
  return text === headerText;
}
