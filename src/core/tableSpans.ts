/**
 * Flatten HTML table cells with colspan/rowspan into a rectangular grid (§8.7).
 */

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

export type TableSpanResult = {
  rows: string[][];
  /** True when at least one cell used colspan or rowspan &gt; 1. */
  expanded: boolean;
};

/**
 * Build a flat matrix: merged cells keep text in the top-left slot;
 * other covered slots stay empty so column count matches the screen.
 */
export function rowsFromTableWithSpans(table: HTMLTableElement): TableSpanResult {
  const matrix: string[][] = [];
  const filled: boolean[][] = [];
  let expanded = false;

  const ensure = (r: number, c: number) => {
    while (matrix.length <= r) {
      matrix.push([]);
      filled.push([]);
    }
    while (matrix[r]!.length <= c) {
      matrix[r]!.push('');
      filled[r]!.push(false);
    }
  };

  const nextFree = (r: number): number => {
    ensure(r, 0);
    let c = 0;
    while (filled[r]![c]) c++;
    ensure(r, c);
    return c;
  };

  [...table.rows].forEach((tr, r) => {
    for (const cell of [...tr.cells]) {
      const cs = Math.max(1, cell.colSpan || 1);
      const rs = Math.max(1, cell.rowSpan || 1);
      if (cs > 1 || rs > 1) expanded = true;
      const text = flatText(cell);
      const c0 = nextFree(r);
      for (let dr = 0; dr < rs; dr++) {
        for (let dc = 0; dc < cs; dc++) {
          ensure(r + dr, c0 + dc);
          filled[r + dr]![c0 + dc] = true;
          if (dr === 0 && dc === 0) matrix[r + dr]![c0 + dc] = text;
        }
      }
    }
  });

  const rows = padRows(matrix.filter((row) => row.some((c) => String(c).trim()) || row.length > 0));
  return { rows: rows.filter((row) => row.some((c) => String(c).trim())), expanded };
}

/** True when the table markup uses merges that need flattening. */
export function tableHasSpans(table: HTMLTableElement): boolean {
  return [...table.querySelectorAll('td, th')].some(
    (cell) => (cell as HTMLTableCellElement).colSpan > 1 || (cell as HTMLTableCellElement).rowSpan > 1,
  );
}
