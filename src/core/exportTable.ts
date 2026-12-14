import { parseRuNumber } from './parseRuNumber';
import { looksLikeImageUrl } from './tableImages';

export function toTsv(rows: string[][]): string {
  return rows.map((r) => r.join('\t')).join('\n');
}

export function toCsv(rows: string[][], sep = ';'): string {
  return rows
    .map((r) =>
      r
        .map((c) => `"${String(c).replace(/"/g, '""')}"`)
        .join(sep),
    )
    .join('\n');
}

function escHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Excel HTML: real numbers without thousand spaces (no text format \@).
 * Text cells stay as text so leading zeros / ids are safe.
 * Picture addresses become clickable links (§7.11).
 */
export function toExcelHtml(rows: string[][]): string {
  const body = rows
    .map(
      (r) =>
        '<tr>' +
        r
          .map((c) => {
            const raw = String(c);
            if (looksLikeImageUrl(raw)) {
              return `<td><a href="${escHtml(raw)}">${escHtml(raw)}</a></td>`;
            }
            const n = parseRuNumber(c);
            if (n !== null) {
              return `<td>${n}</td>`;
            }
            return `<td style="mso-number-format:'\\@'">${escHtml(raw)}</td>`;
          })
          .join('') +
        '</tr>',
    )
    .join('');
  return `<html><head><meta charset="utf-8"></head><body><table border="1">${body}</table></body></html>`;
}
