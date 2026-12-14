/**
 * §8.7 variations (цвет / размер): fold orphan size/color rows into the title.
 * No new «Вариант» column — same cell, « · » separator (D28/D32: no invented fields).
 */

import { looksLikeAuthorToken, looksLikeId, looksLikeTitle, parseRuNumber } from './parseRuNumber';

const SIZE_WORD =
  /^(xxxs|xxs|xs|s|m|l|xl|xxl|xxxl|2xl|3xl|4xl|one\s*size|универсальный|onesize)$/i;

const SIZE_NUM =
  /^(размер\s*)?(\d{2}|\d{2}[.,]\d)\s*(eu|ru|uk|us|eur|см|cm|мм|mm)?$/i;

const COLOR_WORD =
  /^(чёрн(ый|ая|ое|ые)?|черн(ый|ая|ое|ые)?|бел(ый|ая|ое|ые)?|сер(ый|ая|ое|ые)?|красн(ый|ая|ое|ые)?|син(ий|яя|ее|ие)?|зелён(ый|ая|ое|ые)?|зелен(ый|ая|ое|ые)?|жёлт(ый|ая|ое|ые)?|желт(ый|ая|ое|ые)?|коричнев(ый|ая|ое|ые)?|розов(ый|ая|ое|ые)?|фиолетов(ый|ая|ое|ые)?|оранжев(ый|ая|ое|ые)?|бежев(ый|ая|ое|ые)?|голуб(ой|ая|ое|ые)?|бордов(ый|ая|ое|ые)?|black|white|grey|gray|red|blue|green|yellow|brown|pink|purple|orange|beige|navy|silver|gold|khaki)$/i;

export function looksLikeSizeToken(text: string): boolean {
  const t = String(text || '').trim();
  if (!t || t.length > 24) return false;
  if (SIZE_WORD.test(t)) return true;
  if (SIZE_NUM.test(t)) return true;
  // "M / L" or "42-44"
  if (/^(xxs|xs|s|m|l|xl|xxl|xxxl)(\s*[\/|·]\s*(xxs|xs|s|m|l|xl|xxl|xxxl))+$/i.test(t)) return true;
  if (/^\d{2}\s*[-–—]\s*\d{2}$/.test(t)) return true;
  return false;
}

export function looksLikeColorToken(text: string): boolean {
  const t = String(text || '').trim();
  if (!t || t.length > 28) return false;
  if (COLOR_WORD.test(t)) return true;
  // "цвет: синий" / "Color blue"
  const stripped = t.replace(/^(цвет|color)\s*[:\-–]?\s*/i, '').trim();
  if (stripped && stripped !== t && COLOR_WORD.test(stripped)) return true;
  return false;
}

export function looksLikeVariantToken(text: string): boolean {
  const t = String(text || '').trim();
  if (!t) return false;
  if (parseRuNumber(t) !== null && !looksLikeSizeToken(t)) return false;
  if (looksLikeId(t) || looksLikeAuthorToken(t)) return false;
  return looksLikeSizeToken(t) || looksLikeColorToken(t);
}

/** Row is only size/color chips — fold into previous product title. */
export function isVariantContinuationRow(row: string[]): boolean {
  const cells = row.map((c) => String(c ?? '').trim()).filter(Boolean);
  if (!cells.length || cells.length > 4) return false;
  if (cells.some((c) => looksLikeTitle(c) && c.length >= 12 && /\s/.test(c))) return false;
  return cells.every(looksLikeVariantToken);
}

export type VariantMergeResult = {
  rows: string[][];
  merged: number;
};

const HEADERISH = /^(название|наименование|товар|name|title|тема|предмет|цена|price)$/i;

/**
 * Title row + next row of only XL / синий → one title «Name · XL · синий».
 * Does not add columns. Leaves full variant product rows alone.
 */
export function mergeVariantContinuations(rows: string[][]): VariantMergeResult {
  if (rows.length < 2) return { rows, merged: 0 };
  const out: string[][] = [];
  let merged = 0;
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i]!.map((c) => String(c ?? ''));
    const prev = out[out.length - 1];
    const prevTitle = String(prev?.[0] ?? '').trim();
    if (
      prev &&
      looksLikeTitle(prevTitle) &&
      !HEADERISH.test(prevTitle) &&
      isVariantContinuationRow(row)
    ) {
      const bits = row.map((c) => c.trim()).filter(Boolean);
      const title = String(prev[0] ?? '').trim();
      const titleLow = title.toLowerCase();
      const fresh = bits.filter((b) => {
        const low = b.toLowerCase();
        // Whole token only — «M» must not match inside «Item».
        return !titleLow.split(/\s*·\s*|\s+/).includes(low);
      });
      if (fresh.length) {
        prev[0] = `${title} · ${fresh.join(' · ')}`;
      }
      merged++;
      continue;
    }
    out.push([...row]);
  }
  return { rows: out, merged };
}
