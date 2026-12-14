import { looksLikeId, looksLikeTitle, parseRuNumber } from './parseRuNumber';

/**
 * Wide on-screen grids: one record per row, an id inside the name,
 * optional section rows, and a header that must stay aligned.
 * Neutral structure only — no real project names.
 */

function pad(rows: string[][]): string[][] {
  const width = Math.max(0, ...rows.map((r) => r.length));
  return rows.map((row) => {
    const next = [...row];
    while (next.length < width) next.push('');
    return next;
  });
}

function filled(row: string[]): string[] {
  return row.map((cell) => String(cell ?? '').trim()).filter(Boolean);
}

/** Id token. A bare number counts only when it is clearly a code, not a sum. */
export function looksLikeRecordId(text: string, allowBareNumber = false): boolean {
  const t = String(text ?? '')
    .replace(/[\u00a0\u202f]/g, ' ')
    .trim();
  if (!t || t.length > 40 || /\s/.test(t)) return false;
  if (looksLikeId(t)) return true;
  if (parseRuNumber(t) !== null && !/[A-Za-zА-Яа-яЁё]/.test(t)) {
    return allowBareNumber && /^\d{5,12}$/.test(t);
  }
  return /^[A-Za-zА-Яа-яЁё]{1,8}\d{2,}(?:[-_.][A-Za-z0-9][\w.-]*)?$/.test(t);
}

/** "Name (ID-1001)", "Name\\nID-1001", or "Name ID-1001". */
export function splitNameAndId(
  text: string,
): { name: string; id: string; extra: string } | null {
  const raw = String(text ?? '')
    .replace(/[\u00a0\u202f]/g, ' ')
    .trim();
  if (!raw) return null;
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  if (lines.length >= 2) {
    const name = lines[0]!;
    if (!looksLikeTitle(name)) return null;
    const idIdx = lines.slice(1).findIndex((line) => looksLikeRecordId(line, true));
    if (idIdx < 0) return null;
    const id = lines[idIdx + 1]!;
    const extra = lines
      .slice(1)
      .filter((_, index) => index !== idIdx)
      .join(' ')
      .trim();
    return { name, id, extra };
  }
  const paren = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(raw);
  if (paren) {
    const name = paren[1]!.trim();
    const id = paren[2]!.trim();
    if (name && looksLikeTitle(name) && looksLikeRecordId(id, true)) {
      return { name, id, extra: '' };
    }
  }
  const bits = raw.split(/\s+/);
  if (bits.length >= 2) {
    const last = bits[bits.length - 1]!;
    if (looksLikeRecordId(last, false)) {
      const name = bits.slice(0, -1).join(' ');
      if (looksLikeTitle(name)) return { name, id: last, extra: '' };
    }
  }
  return null;
}

function numericRatio(row: string[]): number {
  const cells = filled(row);
  if (!cells.length) return 0;
  return cells.filter((cell) => parseRuNumber(cell) !== null).length / cells.length;
}

export function looksLikeHeaderRow(row: string[], following: string[][]): boolean {
  const cells = filled(row);
  if (cells.length < 2) return false;
  if (numericRatio(row) > 0.34) return false;
  if (cells.some((cell) => cell.length > 42)) return false;
  if (splitNameAndId(String(row[0] ?? ''))) return false;
  const next = following.find((item) => filled(item).length >= 1);
  if (!next) return false;
  if (numericRatio(next) >= 0.25) return true;
  const head = String(row[0] ?? '').trim();
  const first = String(next[0] ?? '').trim();
  if (!head || !first) return false;
  if (looksLikeRecordId(first, true) || looksLikeTitle(first)) {
    if (/^(id|код|название|имя|раздел|наименование|задача)$/i.test(head)) return true;
    if (head.length <= 24 && head.length < first.length) return true;
  }
  return false;
}

function isSectionRow(row: string[]): boolean {
  const cells = filled(row);
  if (cells.length !== 1) return false;
  const text = cells[0]!;
  if (text.length > 80) return false;
  if (parseRuNumber(text) !== null) return false;
  if (looksLikeRecordId(text, true)) return false;
  return looksLikeTitle(text);
}

function nameColumnIndex(rows: string[][]): number {
  const width = Math.max(0, ...rows.map((row) => row.length));
  let best = 0;
  let bestScore = -1;
  for (let col = 0; col < Math.min(width, 4); col++) {
    const values = rows.map((row) => String(row[col] ?? '').trim()).filter(Boolean);
    if (!values.length) continue;
    const titles = values.filter((value) => looksLikeTitle(value) || !!splitNameAndId(value)).length;
    if (titles > bestScore) {
      bestScore = titles;
      best = col;
    }
  }
  return best;
}

function columnIsIds(rows: string[][], col: number): boolean {
  const values = rows.map((row) => String(row[col] ?? '').trim()).filter(Boolean);
  if (!values.length) return false;
  const hits = values.filter((value) => looksLikeRecordId(value, false)).length;
  return hits >= Math.ceil(values.length * 0.6);
}

/**
 * ID column first, then the name, then every other column in the same order.
 * Section rows become a «Раздел» column so numbers stay under the right header.
 */
export function shapeRecordGrid(input: string[][]): {
  rows: string[][];
  shaped: boolean;
  note: string;
} {
  const source = (input || []).map((row) => (row || []).map((cell) => String(cell ?? '')));
  if (!source.length) return { rows: source, shaped: false, note: '' };
  const rows = pad(source);
  const headerIdx = rows.length >= 2 && looksLikeHeaderRow(rows[0]!, rows.slice(1)) ? 0 : -1;
  const body = rows.slice(headerIdx + 1);
  if (!body.length) return { rows, shaped: false, note: '' };

  const sectionFlags = body.map((row) => isSectionRow(row));
  const sectionCount = sectionFlags.filter(Boolean).length;
  const dataCount = body.length - sectionCount;
  const useSections = sectionCount >= 1 && dataCount >= 2;

  let section = '';
  const data: { row: string[]; section: string }[] = [];
  for (let i = 0; i < body.length; i++) {
    if (useSections && sectionFlags[i]) {
      section = filled(body[i]!)[0] || section;
      continue;
    }
    data.push({ row: body[i]!, section: useSections ? section : '' });
  }
  if (!data.length) return { rows, shaped: false, note: '' };

  const dataRows = data.map((item) => item.row);
  const nameIdx = nameColumnIndex(dataRows);
  const dedicated = columnIsIds(dataRows, nameIdx + 1) ? nameIdx + 1 : -1;

  const splits = dataRows.map((row) => splitNameAndId(String(row[nameIdx] ?? '')));
  const splitHits = splits.filter((item, index) => {
    if (!item) return false;
    if (dedicated < 0) return true;
    return !String(dataRows[index]?.[dedicated] ?? '').trim();
  }).length;
  const useSplit = splitHits >= 1 && splitHits >= Math.ceil(data.length * 0.4);
  const useId = dedicated >= 0 || useSplit;
  const extras = splits.map((item) => (useSplit && item ? item.extra : ''));
  const extraHits = extras.filter(Boolean).length;
  const useExtra = extraHits >= 2 && extraHits >= Math.ceil(data.length * 0.5);

  if (!useId && !useSections && !useExtra) return { rows, shaped: false, note: '' };

  const header = headerIdx >= 0 ? rows[headerIdx]! : null;
  const restIndexes: number[] = [];
  const width = rows[0]!.length;
  for (let col = 0; col < width; col++) {
    if (col === nameIdx) continue;
    if (col === dedicated) continue;
    restIndexes.push(col);
  }

  const nameHeader = header ? String(header[nameIdx] ?? '').trim() || 'Название' : 'Название';
  const restHeaders = header
    ? restIndexes.map((col) => String(header[col] ?? '').trim())
    : restIndexes.map(() => '');
  const head = [
    ...(useId ? ['ID'] : []),
    nameHeader,
    ...(useSections ? ['Раздел'] : []),
    ...(useExtra ? ['Пометка'] : []),
    ...restHeaders,
  ];

  const out: string[][] = [head];

  data.forEach((item, index) => {
    const split = useSplit ? splits[index] : null;
    let id = '';
    let name = String(item.row[nameIdx] ?? '').trim();
    if (dedicated >= 0) id = String(item.row[dedicated] ?? '').trim();
    if (split && !id) {
      id = split.id;
      name = split.name;
    } else if (split && id) {
      name = split.name || name;
    }
    if (split?.extra && !useExtra && name === split.name) {
      name = `${name} · ${split.extra}`;
    }
    const extra = useExtra ? extras[index] || '' : '';
    const rest = restIndexes.map((col) => String(item.row[col] ?? '').trim());
    out.push([
      ...(useId ? [id] : []),
      name,
      ...(useSections ? [item.section] : []),
      ...(useExtra ? [extra] : []),
      ...rest,
    ]);
  });

  const shapedRows = pad(out);
  const noteBits = [
    useId ? 'ID в первом столбце, затем название' : '',
    useSections ? 'разделы в своём столбце' : '',
    useExtra ? 'пометки отдельно' : '',
  ].filter(Boolean);
  return { rows: shapedRows, shaped: true, note: noteBits.join('. ') };
}

/** KPI card or label/value lines → two columns: name and value. */
export function shapeSummarySheet(input: string[][]): string[][] | null {
  const pairs: string[][] = [];
  for (const row of input || []) {
    const cells = (row || []).map((cell) => String(cell ?? '').trim()).filter(Boolean);
    if (cells.length < 2) continue;
    if (/^(наименование|название)$/i.test(cells[0]!) && /значение/i.test(cells[1] || '')) continue;
    if (cells.length === 2 && parseRuNumber(cells[0]!) === null) {
      pairs.push([cells[0]!, cells[1]!]);
      continue;
    }
    if (parseRuNumber(cells[1]!) !== null && (looksLikeTitle(cells[0]!) || cells[0]!.length <= 48)) {
      pairs.push([cells[0]!, cells[1]!]);
      let index = 2;
      while (index < cells.length) {
        const label = cells[index]!;
        const value = cells[index + 1];
        if (value != null && parseRuNumber(label) === null && parseRuNumber(value) !== null) {
          pairs.push([label, value]);
          index += 2;
          continue;
        }
        if (parseRuNumber(label) !== null) {
          pairs.push(['', label]);
          index += 1;
          continue;
        }
        index += 1;
      }
    }
  }
  if (pairs.length < 2) return null;
  return [['Наименование', 'Значение'], ...pairs];
}

const PROJECT_CODE = /[A-Za-z]{1,8}\d{3,}(?:[-_][A-Za-z0-9-]+)+/;

/** "157 090" is one amount. A following group of exactly 3 digits is the rest of that amount. */
export function parseGroupedAmounts(text: string): string[] {
  const tokens = String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const cur = tokens[i]!;
    const next = tokens[i + 1];
    if (next && /^\d{1,3}$/.test(cur) && /^\d{3}$/.test(next)) {
      out.push(compactShownNumber(cur + next));
      i += 1;
      continue;
    }
    out.push(compactShownNumber(cur));
  }
  return out;
}

/** True when most cells are a whole record glued into one line. Those columns are not real. */
export function gridIsSmashedShelf(input: string[][]): boolean {
  const cells = (input || [])
    .flatMap((row) => row || [])
    .map((cell) => String(cell ?? '').trim())
    .filter(Boolean);
  if (cells.length < 3) return false;
  const blobs = cells.filter((text) => {
    if (parseRuNumber(text) !== null) return false;
    const match = text.match(PROJECT_CODE);
    if (!match || match.index == null) return false;
    return parseGroupedAmounts(text.slice(match.index + match[0].length)).length >= 3;
  });
  return blobs.length >= 3 && blobs.length >= cells.length * 0.45;
}

/**
 * A cell that already contains the name, the code and several amounts
 * becomes one real row. A shelf of such cells becomes one row per cell.
 */
export function explodeProjectBlobs(input: string[][]): {
  rows: string[][];
  shaped: boolean;
  note: string;
} {
  const cells = (input || []).flatMap((row) => row || []).map((cell) => String(cell ?? '').trim()).filter(Boolean);
  const blobs = cells.filter((text) => {
    const match = text.match(PROJECT_CODE);
    if (!match || match.index == null) return false;
    return parseGroupedAmounts(text.slice(match.index + match[0].length)).length >= 3;
  });
  if (blobs.length < 3 || blobs.length < cells.length * 0.6) {
    return { rows: input, shaped: false, note: '' };
  }
  const records: string[][] = [];
  let width = 3;
  for (const text of blobs) {
    const match = text.match(PROJECT_CODE);
    if (!match || match.index == null) continue;
    const code = match[0];
    const name = text.slice(0, match.index).replace(/\s+/g, ' ').trim();
    const amounts = parseGroupedAmounts(text.slice(match.index + code.length));
    const row = [shortIdFromCode(code), code, name, ...amounts];
    width = Math.max(width, row.length);
    records.push(row);
  }
  if (records.length < 3) return { rows: input, shaped: false, note: '' };
  const header = ['', '', 'Название'];
  while (header.length < width) header.push('');
  return {
    rows: pad([header, ...records]),
    shaped: true,
    note: 'каждая позиция стала строкой: номер, код, название и числа',
  };
}

/** First long digit run, without leading zeros: AB09113-XX → 9113. */
export function shortIdFromCode(code: string): string {
  const match = String(code || '').match(/\d{3,}/);
  if (!match) return '';
  const n = Number(match[0]);
  return Number.isFinite(n) ? String(n) : '';
}

function isProjectCode(text: string): boolean {
  const t = String(text || '').trim();
  if (!t || t.length > 40 || /\s/.test(t)) return false;
  return /^[A-Za-z]{1,8}\d{3,}(?:[-_][A-Za-z0-9-]+)+$/.test(t);
}

function compactShownNumber(raw: string): string {
  const n = parseRuNumber(raw);
  if (n === null) return String(raw ?? '').trim();
  if (Number.isInteger(n)) return String(n);
  const text = String(n);
  if (!text.includes('e') && !text.includes('E')) return text.replace('.', ',');
  return n.toFixed(10).replace(/\.?0+$/, '').replace('.', ',');
}

/**
 * One record: short number, full code, name, then the other cells in order.
 * `nameAt` and `restAt` are the original columns, so headers stay above those numbers.
 */
export function projectParts(cells: string[]): {
  values: string[];
  nameAt: number;
  restAt: number[];
} | null {
  const row = (cells || []).map((cell) => String(cell ?? '').trim());
  let code = '';
  let codeAt = -1;
  let name = '';
  for (let i = 0; i < row.length; i++) {
    const cell = row[i] ?? '';
    if (!cell) continue;
    if (isProjectCode(cell)) {
      code = cell;
      codeAt = i;
      continue;
    }
    const split = splitNameAndId(cell);
    if (split && isProjectCode(split.id)) {
      code = split.id;
      codeAt = i;
      name = split.name;
    }
  }
  if (!code) return null;
  if (!name) {
    const title = row.find((cell, index) => index !== codeAt && looksLikeTitle(cell) && !isProjectCode(cell));
    name = title || '';
  }
  const nameAt = name ? row.findIndex((cell) => cell === name || cell.startsWith(name)) : -1;
  const restAt: number[] = [];
  for (let i = 0; i < row.length; i++) {
    if (i === codeAt || i === nameAt) continue;
    restAt.push(i);
  }
  return {
    values: [shortIdFromCode(code), code, name, ...restAt.map((index) => compactShownNumber(row[index] ?? ''))],
    nameAt,
    restAt,
  };
}

export function splitProjectCells(cells: string[]): string[] | null {
  return projectParts(cells)?.values ?? null;
}

/**
 * Wide list: short number, code, name, then the page's other columns.
 * Needs several project codes so a shop catalog is left alone.
 */
export function shapeProjectTable(input: string[][]): {
  rows: string[][];
  shaped: boolean;
  note: string;
} {
  const rows = (input || []).map((row) => (row || []).map((cell) => String(cell ?? '')));
  if (rows.length < 3) return { rows, shaped: false, note: '' };
  const headerIdx = looksLikeHeaderRow(rows[0]!, rows.slice(1)) ? 0 : -1;
  const body = rows.slice(headerIdx + 1);
  const already = body.filter(
    (row) => /^\d+$/.test(String(row[0] ?? '').trim()) && isProjectCode(String(row[1] ?? '')),
  ).length;
  if (already >= 3) return { rows, shaped: false, note: '' };
  const parts = body.map((row) => projectParts(row));
  const hits = parts.filter(Boolean).length;
  if (hits < 3) return { rows, shaped: false, note: '' };
  const guide = parts.find(Boolean)!;
  const header = headerIdx >= 0 ? rows[headerIdx]! : null;
  const nameHeader =
    header && guide.nameAt >= 0 ? String(header[guide.nameAt] ?? '').trim() || 'Название' : 'Название';
  const metricHeaders = guide.restAt.map((index) => (header ? String(header[index] ?? '').trim() : ''));
  const out: string[][] = [['', '', nameHeader, ...metricHeaders]];
  parts.forEach((item, index) => {
    if (item) {
      out.push(item.values);
      return;
    }
    const title = body[index]?.map((cell) => cell.trim()).find((cell) => looksLikeTitle(cell));
    if (title) out.push(['', '', title]);
  });
  return {
    rows: pad(out),
    shaped: true,
    note: 'номер, код, название, затем остальные столбцы',
  };
}

/** Two columns of name and number, then the wide table under them. */
export function stackFactsAbove(facts: string[][], table: string[][]): string[][] {
  const pairs: string[][] = [];
  for (const row of facts || []) {
    const cells = (row || []).map((cell) => String(cell ?? '').trim()).filter(Boolean);
    if (cells.length < 2) continue;
    if (/^(наименование|название)$/i.test(cells[0]!) && /значение/i.test(cells[1] || '')) continue;
    if (parseRuNumber(cells[0]!) !== null) continue;
    pairs.push([cells[0]!, compactShownNumber(cells[1]!)]);
  }
  if (pairs.length < 2) return table;
  const width = Math.max(2, ...table.map((row) => row.length), 2);
  const top = pairs.map((row) => {
    const next = [...row];
    while (next.length < width) next.push('');
    return next;
  });
  const blank = Array.from({ length: width }, () => '');
  const below = table.map((row) => {
    const next = [...row];
    while (next.length < width) next.push('');
    return next;
  });
  return [...top, blank, ...below];
}
