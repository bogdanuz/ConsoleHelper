/**
 * Drop marketplace / page chrome noise from captured cells.
 * Neutral heuristics only — no site-specific names.
 */

import { parseRuNumber } from './parseRuNumber';

const CHROME_EXACT =
  /^(реклама|избранное|в избранное|купить|добавить|показать ещё|ещё|лс|профиль|войти|регистрация|подписка|принять|хорошая цена|распродажа|хит|new|sale|wishlist|новая тема|создать тему|закреплено|важно|объявление|подписаться|отписаться|правила раздела|поиск по разделу|главная|разделы|уведомления|выход|корзина|в корзину|сравнить|каталог|помощь|о сайте|о проекте|наверх|лента|сообщения|личный кабинет|мои темы|мои сообщения|закрыть|меню|навигация|форум|трекер|согласен|принять все|cookie|куки|склад|склады|пункт выдачи|пункты выдачи|самовывоз|доставка|бесплатная доставка|в наличии|нет в наличии|под заказ|забрать сегодня|магазин рядом|выбор покупателей|хит продаж|суперцена|гарантия|рассрочка|кэшбэк|кешбэк|sponsor|sponsored|промо|партнёр|партнер)$/i;

const PAGINATION =
  /^(стр\.?\s*\d+|страница\s*\d+|\d+\s*из\s*\d+|‹|›|«|»|\.{3}|…|[1-9]\d?\s*[·•\|]\s*[1-9]\d?)$/i;

const CURRENCY_ONLY = /^(₽|руб\.?|р\.?|\$|€|£)$/i;
const CURRENCY_TAIL = /^(₽\s*вместо|вместо|\/)$/i;

/** True when the cell is JSON widgets, chrome, or a broken scientific “id”. */
export function isJunkCell(raw: string): boolean {
  const t = String(raw ?? '').trim();
  if (!t) return false;

  if (t.length >= 8 && t.startsWith('{') && (/"widgets"/i.test(t) || /"\w+"\s*:/.test(t))) {
    return true;
  }
  if (t.length >= 8 && t.startsWith('[') && t.includes('{') && t.includes('}')) {
    return true;
  }
  // Excel / parse artifact: 3,03E+20 instead of a long article id
  if (/^\d([.,]\d+)?[eE][+\-]?\d+$/.test(t) && t.length >= 6) {
    return true;
  }
  if (CHROME_EXACT.test(t) || PAGINATION.test(t)) return true;
  return false;
}

/** Drop lone «₽» / «вместо» / «/» that sit next to a price cell. */
export function coalescePriceCells(row: string[]): { row: string[]; cleared: number } {
  let cleared = 0;
  const out: string[] = [];
  for (const raw of row) {
    const cell = String(raw ?? '').trim();
    if (!cell) {
      out.push('');
      continue;
    }
    const prev = [...out].reverse().find((c) => String(c).trim()) ?? '';
    if (
      (CURRENCY_ONLY.test(cell) || CURRENCY_TAIL.test(cell)) &&
      prev &&
      parseRuNumber(prev) !== null
    ) {
      cleared++;
      continue;
    }
    out.push(raw);
  }
  return { row: out, cleared };
}

export type ScrubResult = {
  rows: string[][];
  cleared: number;
  droppedRows: number;
};

/** Clear junk cells, glue price noise, drop rows that became empty. */
export function scrubTableRows(input: string[][]): ScrubResult {
  let cleared = 0;
  const mapped = input.map((row) => {
    const cleaned = row.map((cell) => {
      if (isJunkCell(cell)) {
        cleared++;
        return '';
      }
      return cell;
    });
    const coalesced = coalescePriceCells(cleaned);
    cleared += coalesced.cleared;
    return coalesced.row;
  });
  const rows = mapped.filter((row) => row.some((c) => String(c).trim()));
  return {
    rows,
    cleared,
    droppedRows: mapped.length - rows.length,
  };
}
