import { parseRuNumber } from './parseRuNumber';

export function filterRowsByQuery(rows: string[][], query: string): string[][] {
  const q = query.trim().toLowerCase();
  if (!q) return rows.map((r) => [...r]);
  return rows.filter((row) => row.some((c) => String(c).toLowerCase().includes(q)));
}

export function filterNonEmptyRows(rows: string[][]): string[][] {
  return rows.filter((row) => row.some((c) => String(c).trim()));
}

export type CellRef = { r: number; c: number };

export function cellKey(ref: CellRef): string {
  return `${ref.r}:${ref.c}`;
}

export type SelectionStats = {
  count: number;
  sum: number;
  numericCount: number;
  avg: number | null;
  min: number | null;
  max: number | null;
  uniqueCount: number;
};

export function sumSelectedCells(
  rows: string[][],
  selected: Iterable<string>,
): SelectionStats {
  let count = 0;
  let sum = 0;
  let numericCount = 0;
  let min: number | null = null;
  let max: number | null = null;
  const unique = new Set<string>();
  for (const key of selected) {
    count++;
    const [rs, cs] = key.split(':');
    const r = Number(rs);
    const c = Number(cs);
    const raw = rows[r]?.[c];
    if (raw == null) continue;
    const text = String(raw).trim().replace(/\s+/g, ' ').toLowerCase();
    if (text) unique.add(text);
    const n = parseRuNumber(String(raw));
    if (n === null) continue;
    sum += n;
    numericCount++;
    if (min === null || n < min) min = n;
    if (max === null || n > max) max = n;
  }
  return {
    count,
    sum,
    numericCount,
    avg: numericCount ? sum / numericCount : null,
    min,
    max,
    uniqueCount: unique.size,
  };
}

/** Plain Russian line for the studio status row. */
export function formatSelectionSummary(stats: SelectionStats): string {
  if (!stats.count) {
    return 'Выбрано: 0 · кликни по числам или по номеру столбца — появится сумма';
  }
  const uniq =
    stats.uniqueCount > 0 ? ` · Уникальных: ${stats.uniqueCount}` : '';
  if (!stats.numericCount) {
    return `Выбрано: ${stats.count}${uniq} · Сумма: — (среди выбранных нет чисел)`;
  }
  const fmt = (n: number) => n.toLocaleString('ru-RU', { maximumFractionDigits: 6 });
  const avg = stats.avg == null ? '—' : fmt(stats.avg);
  const min = stats.min == null ? '—' : fmt(stats.min);
  const max = stats.max == null ? '—' : fmt(stats.max);
  return (
    `Выбрано: ${stats.count} · Сумма: ${fmt(stats.sum)} · Среднее: ${avg} · Мин: ${min} · Макс: ${max} · Чисел: ${stats.numericCount}${uniq}`
  );
}

/**
 * Copy selected cells as TSV (Excel-friendly). Gaps become empty cells;
 * only the bounding box of selected cells is exported.
 */
export function selectionAsTsv(
  rows: string[][],
  selected: Iterable<string>,
  hiddenCols?: Set<number> | Iterable<number>,
): string {
  const hidden =
    hiddenCols instanceof Set
      ? hiddenCols
      : new Set(hiddenCols ? [...hiddenCols] : []);
  const cells: Array<{ r: number; c: number; v: string }> = [];
  for (const key of selected) {
    const [rs, cs] = key.split(':');
    const r = Number(rs);
    const c = Number(cs);
    if (!Number.isFinite(r) || !Number.isFinite(c) || hidden.has(c)) continue;
    cells.push({ r, c, v: String(rows[r]?.[c] ?? '') });
  }
  if (!cells.length) return '';
  const r1 = Math.min(...cells.map((x) => x.r));
  const r2 = Math.max(...cells.map((x) => x.r));
  const c1 = Math.min(...cells.map((x) => x.c));
  const c2 = Math.max(...cells.map((x) => x.c));
  const map = new Map(cells.map((x) => [`${x.r}:${x.c}`, x.v]));
  const lines: string[] = [];
  for (let r = r1; r <= r2; r++) {
    const cols: string[] = [];
    for (let c = c1; c <= c2; c++) {
      if (hidden.has(c)) continue;
      cols.push(map.get(`${r}:${c}`) ?? '');
    }
    lines.push(cols.join('\t'));
  }
  return lines.join('\n');
}

/** After deleting row at deletedIndex, shift selection keys so sums stay on the same cells. */
export function remapSelectionAfterRowDelete(
  selected: Iterable<string>,
  deletedIndex: number,
): string[] {
  const next: string[] = [];
  for (const key of selected) {
    const [rs, cs] = key.split(':');
    const r = Number(rs);
    const c = Number(cs);
    if (!Number.isFinite(r) || !Number.isFinite(c)) continue;
    if (r === deletedIndex) continue;
    if (r > deletedIndex) next.push(`${r - 1}:${c}`);
    else next.push(key);
  }
  return next;
}
