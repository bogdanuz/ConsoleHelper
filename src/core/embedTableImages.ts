/**
 * §7.11 — optional embedded thumbnails in the Excel HTML fallback.
 * Real .xlsx stays links-only (SheetJS community has no write drawings).
 */

import { parseRuNumber } from './parseRuNumber';
import { looksLikeImageUrl } from './tableImages';
import { sniffImage } from './textDoc';

export const MAX_EMBED_IMAGES = 40;
export const MAX_THUMB_EDGE = 96;
/** Skip huge originals before shrink (bytes). */
export const MAX_SOURCE_BYTES = 2_500_000;

export type ImageCellRef = { r: number; c: number; url: string };

/** Every cell that looks like a picture address (row-major). */
export function listImageCells(rows: string[][]): ImageCellRef[] {
  const out: ImageCellRef[] = [];
  rows.forEach((row, r) => {
    row.forEach((cell, c) => {
      const url = String(cell || '').trim();
      if (looksLikeImageUrl(url)) out.push({ r, c, url });
    });
  });
  return out;
}

/** Unique picture URLs, capped for a light download. */
export function uniqueImageUrls(rows: string[][], limit = MAX_EMBED_IMAGES): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const cell of listImageCells(rows)) {
    if (seen.has(cell.url)) continue;
    seen.add(cell.url);
    out.push(cell.url);
    if (out.length >= limit) break;
  }
  return out;
}

export function mimeFromSniff(ext: string): string {
  if (ext === 'png') return 'image/png';
  if (ext === 'gif') return 'image/gif';
  if (ext === 'jpeg') return 'image/jpeg';
  return 'application/octet-stream';
}

/** data: URL for HTML Excel; null if not a known raster. */
export function bytesToDataUrl(bytes: Uint8Array): string | null {
  const kind = sniffImage(bytes);
  if (!kind) return null;
  const mime = mimeFromSniff(kind.ext);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

function escHtml(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Excel HTML with optional embedded thumbs in picture cells.
 * `thumbs` maps original URL → data URL (or omit → hyperlink only).
 */
export function toExcelHtmlWithImages(rows: string[][], thumbs: Record<string, string> = {}): string {
  const body = rows
    .map(
      (r) =>
        '<tr>' +
        r
          .map((c) => {
            const raw = String(c);
            if (looksLikeImageUrl(raw)) {
              const data = thumbs[raw];
              if (data) {
                return (
                  `<td style="text-align:center;vertical-align:middle">` +
                  `<img src="${data}" width="64" height="64" alt=""><br>` +
                  `<a href="${escHtml(raw)}">Открыть</a></td>`
                );
              }
              return `<td><a href="${escHtml(raw)}">${escHtml(raw)}</a></td>`;
            }
            const n = parseRuNumber(c);
            if (n !== null) return `<td>${n}</td>`;
            return `<td style="mso-number-format:'\\@'">${escHtml(raw)}</td>`;
          })
          .join('') +
        '</tr>',
    )
    .join('');
  return (
    `<html><head><meta charset="utf-8"></head><body>` +
    `<table border="1">${body}</table></body></html>`
  );
}
