/**
 * Pull «нет в наличии» / «скоро» out of mixed cells into a «Наличие» column (§8.7).
 */

export type StockKind = 'out' | 'soon' | 'ok' | 'order' | '';

export type StockExtractResult = {
  rows: string[][];
  added: boolean;
  /** How many data rows got a stock label. */
  labeled: number;
};

/** JS `\b` is ASCII-only — use explicit edges for Cyrillic phrases. */
const EDGE = '(?:^|[^A-Za-zА-Яа-яЁё0-9])';
const EDGE_END = '(?=[^A-Za-zА-Яа-яЁё0-9]|$)';
const OUT_RE = new RegExp(
  `${EDGE}(нет\\s+в\\s+наличии|нету|sold\\s*out|out\\s+of\\s+stock|unavailable|недоступен[ао]?)${EDGE_END}`,
  'i',
);
const SOON_RE = new RegExp(
  `${EDGE}(скоро(?:\\s+в\\s+продаже)?|ожидается|coming\\s+soon|pre-?order|предзаказ)${EDGE_END}`,
  'i',
);
const ORDER_RE = new RegExp(`${EDGE}(под\\s+заказ|на\\s+заказ|to\\s+order)${EDGE_END}`, 'i');
const OK_RE = new RegExp(
  `${EDGE}(в\\s+наличии|есть\\s+в\\s+наличии|in\\s+stock|available|доступен[ао]?)${EDGE_END}`,
  'i',
);

const HEADER_STOCK = /^(наличие|статус|stock|availability)$/i;

export function classifyStockText(text: string): StockKind {
  const t = String(text || '').trim();
  if (!t) return '';
  if (OUT_RE.test(t)) return 'out';
  if (SOON_RE.test(t)) return 'soon';
  if (ORDER_RE.test(t)) return 'order';
  if (OK_RE.test(t)) return 'ok';
  return '';
}

export function stockLabel(kind: StockKind): string {
  if (kind === 'out') return 'Нет в наличии';
  if (kind === 'soon') return 'Скоро';
  if (kind === 'order') return 'Под заказ';
  if (kind === 'ok') return 'В наличии';
  return '';
}

/** Strip stock phrases from a cell; keep the rest (price, title, …). */
export function stripStockPhrase(text: string): string {
  return String(text || '')
    .replace(/нет\s+в\s+наличии|нету|sold\s*out|out\s+of\s+stock|unavailable|недоступен[ао]?/gi, ' ')
    .replace(/скоро(?:\s+в\s+продаже)?|ожидается|coming\s+soon|pre-?order|предзаказ/gi, ' ')
    .replace(/под\s+заказ|на\s+заказ|to\s+order/gi, ' ')
    .replace(/есть\s+в\s+наличии|в\s+наличии|in\s+stock|available|доступен[ао]?/gi, ' ')
    .replace(/[·|–—,/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const looksLikeHeaderRow = (row: string[]): boolean => {
  const filled = row.map((c) => String(c).trim()).filter(Boolean);
  if (!filled.length) return false;
  const titleish = filled.filter((c) =>
    /^(название|наименование|товар|цена|price|name|title|фото|код|id)$/i.test(c),
  ).length;
  return titleish >= 1 && !filled.some((c) => /^\d/.test(c));
};

/**
 * If any row mentions stock, add a «Наличие» column and clean mixed cells.
 * Skips when a stock header already exists.
 */
export function extractStockColumn(rows: string[][]): StockExtractResult {
  if (rows.length < 1) return { rows, added: false, labeled: 0 };

  const hasHeader = looksLikeHeaderRow(rows[0]!);
  if (hasHeader && rows[0]!.some((c) => HEADER_STOCK.test(String(c).trim()))) {
    return { rows: rows.map((r) => [...r]), added: false, labeled: 0 };
  }

  const width = Math.max(0, ...rows.map((r) => r.length));
  let labeled = 0;
  const body = rows.map((row, ri) => {
    const next = [...row];
    while (next.length < width) next.push('');
    if (hasHeader && ri === 0) {
      next.push('Наличие');
      return next;
    }
    let kind: StockKind = '';
    let col = -1;
    for (let c = 0; c < next.length; c++) {
      const found = classifyStockText(String(next[c] ?? ''));
      if (found) {
        kind = found;
        col = c;
        break;
      }
    }
    if (kind && col >= 0) {
      labeled++;
      next[col] = stripStockPhrase(String(next[col] ?? ''));
      next.push(stockLabel(kind));
    } else {
      next.push('');
    }
    return next;
  });

  if (labeled === 0) return { rows: rows.map((r) => [...r]), added: false, labeled: 0 };

  if (!hasHeader) {
    const head = Array.from({ length: width }, () => '');
    head.push('Наличие');
    body.unshift(head);
  }

  return { rows: body, added: true, labeled };
}
