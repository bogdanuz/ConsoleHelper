import { maybeReshapeCardShelf } from './cardShelf';
import { explodeProjectBlobs, shapeProjectTable, shapeRecordGrid, shapeSummarySheet } from './recordGrid';
import { detectGridForm } from './detectLayout';
import { findDuplicateRows } from './duplicateRows';
import { maybeReshapeMetricStrip } from './metricStrip';
import { normalizeRows } from './normalizeRows';
import { pairLabelValues } from './pairLabelValues';
import { looksLikeAuthorToken, looksLikeId, looksLikeTitle, parseRuNumber } from './parseRuNumber';
import { normalizePriceColumns } from './priceCell';
import { mergeVariantContinuations } from './productVariant';
import { normalizeRelativeDates } from './relativeDate';
import { extractStockColumn } from './stockStatus';
import { dropStickyHeaderDupes } from './stickyHeader';
import type { Fragment } from './types';

export type CaptureModeInput = {
  rows: string[][];
  frags?: Fragment[] | null;
  labelValues?: boolean;
  codeColumn?: boolean;
  mergePx?: number;
};

/**
 * Base grid stays as captured.
 * «Подпись и число» replaces it only when the block really looks like labels over numbers.
 * «Код в столбец» then runs on that result and inserts a column only if a code is found.
 */
export function applyCaptureModes(input: CaptureModeInput): { rows: string[][]; note: string } {
  let rows = input.rows.map((r) => [...r]);
  let note = '';
  const sticky = dropStickyHeaderDupes(rows);
  if (sticky.removed) {
    rows = sticky.rows;
    note = note || `убрано ${sticky.removed} повтор шапки`;
  }
  const variants = mergeVariantContinuations(rows);
  if (variants.merged) {
    rows = variants.rows;
    note = note || `размер/цвет в название (${variants.merged})`;
  }
  if (input.labelValues) {
    if (input.frags && input.frags.length) {
      const paired = pairLabelValues(input.frags, input.mergePx ?? 10);
      if (paired.use) rows = paired.rows;
      else note = 'не похоже на подписи над числами';
    } else note = 'не похоже на подписи над числами';
  }
  if (input.codeColumn) {
    const exploded = explodeProjectBlobs(rows);
    if (exploded.shaped) {
      rows = exploded.rows;
      note = note || exploded.note;
    }
    const metrics = exploded.shaped ? { reshaped: false, rows } : maybeReshapeMetricStrip(rows);
    if (metrics.reshaped) {
      const sheet = shapeSummarySheet(metrics.rows);
      if (sheet) {
        rows = sheet;
        note = note || 'сводка: название и число';
      } else {
        rows = metrics.rows;
        note = note || 'карточки показателей: по блокам, не по столбцам экрана';
      }
    } else if (!exploded.shaped) {
      const shelf = maybeReshapeCardShelf(rows);
      if (shelf.reshaped) {
        rows = shelf.rows;
        note = note || 'сетка товаров: по блокам, не по столбцам экрана';
      }
    }
    rows = normalizeRows(rows, { mergeIdRows: true, splitMultilineName: true }).rows;
    rows = ensureCatalogHeaders(rows).rows;
    const shaped = shapeRecordGrid(rows);
    if (shaped.shaped) {
      rows = shaped.rows;
      note = note || shaped.note;
    }
  }
  const stock = extractStockColumn(rows);
  if (stock.added) {
    rows = stock.rows;
    note = note || `столбец «Наличие» (${stock.labeled})`;
  }
  const dates = normalizeRelativeDates(rows);
  if (dates.changed) {
    rows = dates.rows;
    note = note || `даты «вчера» → календарь (${dates.changed})`;
  }
  const prices = normalizePriceColumns(rows);
  if (prices.changed) {
    rows = prices.rows;
    note = note || prices.note;
  }
  const dups = findDuplicateRows(rows, true);
  if (dups.count) {
    note = note || `повтор строк: ${dups.count} (подсвечены)`;
  }
  return { rows, note };
}

/** Hint only. Does not change the table. */
export function suggestHeaderRow(rows: string[][]): boolean {
  if (rows.length < 2) return false;
  const head = rows[0] ?? [];
  const next = rows[1] ?? [];
  const filled = head.filter((c) => String(c).trim()).length;
  if (!filled) return false;
  const numbersInHead = head.filter((c) => parseRuNumber(String(c)) !== null).length;
  if (numbersInHead) return false;
  const textish = head.filter((c) => looksLikeTitle(String(c))).length;
  const nums = next.filter((c) => parseRuNumber(String(c)) !== null).length;
  return textish >= 1 && textish >= Math.ceil(filled * 0.5) && nums >= 1;
}

const HEADER_NAME =
  /^(название|наименование|товар|name|title|item|тема|subject|код|id|артикул)$/i;

function looksLikeStatCell(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  if (parseRuNumber(t) !== null) return true;
  if (/^\d+[\s\u00a0]*(отзыв|ответ|сообщ|коммент|сид|пир|скачиван)/i.test(t)) return true;
  if (/^\d+([.,]\d+)?\s*(б|байт|kb|mb|gb|tb|кб|мб|гб|тб)/i.test(t)) return true;
  if (/^(вчера|сегодня|завтра)$/i.test(t) || /^\d{1,2}[./]\d{1,2}/.test(t)) return true;
  if (/^[1-5]([.,]\d+)?\s*★?$/.test(t) || /%$/.test(t)) return true;
  return false;
}

function looksLikeCatalogGrid(rows: string[][]): boolean {
  let hits = 0;
  const sample = rows.slice(0, Math.min(8, rows.length));
  for (const row of sample) {
    const first = String(row[0] ?? '').trim();
    // Short one-word labels (Budget, CAPEX) are not product cards
    if (!looksLikeTitle(first) || (first.length < 12 && !/\s/.test(first))) continue;
    if (row.slice(1).some((c) => looksLikeStatCell(String(c ?? '')))) hits++;
  }
  return hits >= 2;
}

function looksLikeBrandCell(text: string): boolean {
  const t = text.trim();
  if (!t || t.length > 28) return false;
  if (parseRuNumber(t) !== null) return false;
  if (/отзыв|ответ|сообщ|₽|%/i.test(t)) return false;
  if (/^(вчера|сегодня|завтра)$/i.test(t) || /^\d{1,2}[./]\d{1,2}/.test(t)) return false;
  if (looksLikeAuthorToken(t) && /[0-9._@-]/.test(t)) return false;
  if (t.split(/\s+/).length > 3) return false;
  return /^[A-Za-zА-Яа-яёЁ][A-Za-zА-Яа-яёЁ0-9 .&'-]{1,27}$/u.test(t);
}

function isPriceLikeColumn(col: number, sample: string[][]): boolean {
  const vals = sample.map((r) => String(r[col] ?? '').trim()).filter(Boolean);
  if (!vals.length) return false;
  if (vals.some((v) => /отзыв|ответ|сообщ|%$/i.test(v))) return false;
  if (vals.some((v) => /^[1-5]([.,]\d+)?\s*★?$/.test(v) || /^\d+([.,]\d+)?\s*\/\s*5$/.test(v))) {
    return false;
  }
  return vals.filter((v) => parseRuNumber(v) !== null).length >= Math.ceil(vals.length * 0.6);
}

function labelForColumn(col: number, sample: string[][], usedId: boolean, topicList: boolean): string {
  const vals = sample
    .map((r) => String(r[col] ?? '').trim())
    .filter(Boolean);
  if (vals.some((v) => /отзыв/i.test(v))) return 'Отзывы';
  if (vals.some((v) => /(ответ|сообщ|коммент)/i.test(v))) return 'Ответы';
  if (vals.some((v) => /(сид|пир|скачиван)/i.test(v))) return 'Сиды';
  if (vals.some((v) => /^\d+([.,]\d+)?\s*(б|байт|kb|mb|gb|tb|кб|мб|гб|тб)/i.test(v))) {
    return 'Размер';
  }
  if (vals.some((v) => /^(вчера|сегодня|завтра)$/i.test(v) || /^\d{1,2}[./]\d{1,2}/.test(v))) {
    return 'Дата';
  }
  if (vals.some((v) => /%$/.test(v))) return 'Скидка';
  if (vals.some((v) => /^[1-5]([.,]\d+)?\s*★?$/.test(v) || /^\d+([.,]\d+)?\s*\/\s*5$/.test(v))) {
    return 'Рейтинг';
  }
  if (
    topicList &&
    vals.length >= 2 &&
    vals.filter((v) => looksLikeAuthorToken(v)).length >= Math.ceil(vals.length * 0.6)
  ) {
    return 'Автор';
  }
  if (
    !topicList &&
    vals.length >= 2 &&
    vals.filter((v) => looksLikeBrandCell(v)).length >= Math.ceil(vals.length * 0.6)
  ) {
    return 'Бренд';
  }
  if (col === 1 && usedId) return 'Код';
  if (vals.some((v) => parseRuNumber(v) !== null)) {
    if (topicList) return `Число ${col + 1}`;
    let priceBefore = 0;
    for (let c = usedId ? 2 : 1; c < col; c++) {
      if (isPriceLikeColumn(c, sample)) priceBefore++;
    }
    if (isPriceLikeColumn(col, sample)) {
      if (priceBefore === 0) return 'Цена';
      if (priceBefore === 1) return 'Старая цена';
    }
    if (col === (usedId ? 2 : 1)) return 'Цена';
    return `Число ${col + 1}`;
  }
  return `Колонка ${col + 1}`;
}

/**
 * Prepend Название | Цена | … when the grid looks like a catalog without a header.
 */
export function ensureCatalogHeaders(rows: string[][]): { rows: string[][]; added: boolean } {
  if (rows.length < 1) return { rows, added: false };
  const first = String(rows[0]?.[0] ?? '').trim();
  if (HEADER_NAME.test(first) || suggestHeaderRow(rows)) {
    return { rows, added: false };
  }
  if (!looksLikeCatalogGrid(rows)) return { rows, added: false };

  const width = Math.max(1, ...rows.map((r) => r.length));
  const sample = rows.slice(0, Math.min(8, rows.length));
  const topicList = detectGridForm(rows).form === 'topic-list';
  const usedId = sample.some((r) => {
    const c = String(r[1] ?? '').trim();
    return !!c && (looksLikeId(c) || (/^[A-Za-zА-Яа-я].*\d/.test(c) && c.length <= 16 && !/\s/.test(c)));
  });

  const header: string[] = [];
  for (let c = 0; c < width; c++) {
    if (c === 0) header.push(topicList ? 'Тема' : 'Название');
    else header.push(labelForColumn(c, sample, usedId, topicList));
  }

  const padded = rows.map((r) => {
    const next = [...r];
    while (next.length < width) next.push('');
    return next;
  });
  return { rows: [header, ...padded], added: true };
}
