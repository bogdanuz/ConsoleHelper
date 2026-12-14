import { looksLikeKeepAsText } from './keepAsText';
import { isPercentText, parseRuNumber } from './parseRuNumber';
import { looksLikeImageUrl } from './tableImages';

export type XlsxSheetJs = {
  utils: {
    aoa_to_sheet: (data: (string | number)[][]) => Record<string, unknown>;
    book_new: () => unknown;
    book_append_sheet: (wb: unknown, ws: unknown, name: string) => void;
    encode_cell?: (addr: { r: number; c: number }) => string;
  };
  write: (wb: unknown, opts: { bookType: string; type: string }) => ArrayBuffer;
};

/** Convert grid to AOA with real numbers where parseable. */
export function gridToAoa(rows: string[][]): (string | number)[][] {
  return rows.map((row) =>
    row.map((cell) => {
      const raw = String(cell);
      if (isPercentText(raw)) return raw;
      if (looksLikeKeepAsText(raw)) return raw;
      const n = parseRuNumber(raw);
      return n === null ? raw : n;
    }),
  );
}

/** Mark picture URL cells as clickable hyperlinks (§7.11). */
export function applyImageHyperlinks(
  ws: Record<string, unknown>,
  rows: string[][],
  encodeCell?: (addr: { r: number; c: number }) => string,
): void {
  const encode =
    encodeCell ||
    ((addr: { r: number; c: number }) => {
      let c = addr.c;
      let col = '';
      do {
        col = String.fromCharCode(65 + (c % 26)) + col;
        c = Math.floor(c / 26) - 1;
      } while (c >= 0);
      return col + String(addr.r + 1);
    });
  rows.forEach((row, r) => {
    row.forEach((cell, c) => {
      const raw = String(cell);
      if (!looksLikeImageUrl(raw)) return;
      const ref = encode({ r, c });
      const entry = ws[ref] as { l?: { Target: string; Tooltip: string }; v?: unknown } | undefined;
      if (!entry || typeof entry !== 'object') return;
      entry.l = { Target: raw, Tooltip: 'Открыть фото' };
    });
  });
}

export function buildXlsxArrayBuffer(XLSX: XlsxSheetJs, rows: string[][]): ArrayBuffer {
  const aoa = gridToAoa(rows);
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  applyImageHyperlinks(ws, rows, XLSX.utils.encode_cell?.bind(XLSX.utils));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  return XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer;
}
