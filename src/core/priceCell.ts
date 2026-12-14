/**
 * «от 1 000 ₽», ranges, multi-currency cells (§8.7).
 * Does not invent new columns — only simplifies the cell itself.
 */

export type PriceKind = 'plain' | 'from' | 'range' | 'multi';

export type PriceParse = {
  kind: PriceKind;
  /** Main amount for Excel (lower bound for ranges / «от»). */
  amount: number;
  /** Upper bound for ranges (kept for callers; not written as a new column). */
  amountTo?: number;
  currency?: string;
  /** Extra amounts when several currencies sit in one cell. */
  extras?: { amount: number; currency?: string }[];
};

const CURRENCY_MAP: { re: RegExp; code: string }[] = [
  { re: /₽|руб\.?|р\.|rub/i, code: 'RUB' },
  { re: /\$|usd|долл/i, code: 'USD' },
  { re: /€|eur|евро/i, code: 'EUR' },
  { re: /£|gbp/i, code: 'GBP' },
];

const NUM_CHUNK =
  /-?\d{1,3}(?:[\s\u00a0]\d{3})*(?:[.,]\d+)?|-?\d+(?:[.,]\d+)?/g;

const toNumber = (raw: string): number | null => {
  const cleaned = raw.replace(/[\s\u00a0]/g, '').replace(/,/g, '.');
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
};

const detectCurrency = (slice: string): string | undefined => {
  for (const { re, code } of CURRENCY_MAP) {
    if (re.test(slice)) return code;
  }
  return undefined;
};

/**
 * Rich parse for a single price-like cell. Null when nothing numeric found.
 */
export function parsePriceCell(raw: string): PriceParse | null {
  const s = String(raw || '').trim();
  if (!s || s === '—' || s === '-' || s === '–') return null;

  // SKU / codes like ID-1001-A are not prices.
  if (/[A-Za-zА-Яа-я]/.test(s) && !/[₽$€£]/.test(s) && !/(руб|usd|eur|gbp|долл|евро|от\s+\d|from\s+\d)/i.test(s)) {
    return null;
  }

  const from = /^(от|from|≈|~)\s+/i.test(s);
  const chunks = [...s.matchAll(NUM_CHUNK)].map((m) => ({
    text: m[0],
    index: m.index ?? 0,
    amount: toNumber(m[0]),
  }));
  const nums = chunks.filter((c) => c.amount != null) as {
    text: string;
    index: number;
    amount: number;
  }[];
  if (!nums.length) return null;

  const rangeHit = /(\d[\d\s\u00a0.,]*)\s*[–—−-]\s*(\d[\d\s\u00a0.,]*)/.exec(s);
  if (rangeHit && nums.length >= 2) {
    const a = toNumber(rangeHit[1]!);
    const b = toNumber(rangeHit[2]!);
    if (a != null && b != null && a !== b) {
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      if (!detectCurrency(s) && hi > 100000 && String(Math.trunc(hi)).length >= 6) {
        /* fall through — likely not a shop price range */
      } else {
        return {
          kind: 'range',
          amount: lo,
          amountTo: hi,
          currency: detectCurrency(s),
        };
      }
    }
  }

  const withCur = nums
    .map((n) => {
      const after = s.slice(n.index, n.index + n.text.length + 12);
      const before = s.slice(Math.max(0, n.index - 4), n.index + n.text.length);
      return { amount: n.amount, currency: detectCurrency(after) || detectCurrency(before) };
    })
    .filter((n) => n.currency);
  const uniqueCur = new Set(withCur.map((x) => x.currency));
  if (uniqueCur.size >= 2 && withCur.length >= 2) {
    const rub = withCur.find((x) => x.currency === 'RUB');
    const primary = rub || withCur[0]!;
    return {
      kind: 'multi',
      amount: primary.amount,
      currency: primary.currency,
      extras: withCur.filter((x) => x !== primary),
    };
  }

  const amount = nums[0]!.amount;
  const currency = detectCurrency(s);
  if (from) return { kind: 'from', amount, currency };
  return { kind: 'plain', amount, currency };
}

/** Compact text for a grid cell after price normalize. */
export function formatPriceAmount(n: number): string {
  if (Number.isInteger(n)) return String(n);
  const s = String(n);
  if (!/[eE]/.test(s)) return s;
  return n.toFixed(10).replace(/\.?0+$/, '');
}

/**
 * Simplify price cells in place: «от» / range / multi-currency → one number.
 * Never adds columns.
 */
export function normalizePriceColumns(rows: string[][]): {
  rows: string[][];
  changed: number;
  note: string;
} {
  if (!rows.length) return { rows: [], changed: 0, note: '' };

  let changed = 0;
  const next = rows.map((row) =>
    row.map((cell) => {
      const p = parsePriceCell(String(cell));
      if (!p || p.kind === 'plain') return cell;
      changed++;
      return formatPriceAmount(p.amount);
    }),
  );
  return {
    rows: next,
    changed,
    note: changed ? 'цены «от» / диапазон → одно число' : '',
  };
}
