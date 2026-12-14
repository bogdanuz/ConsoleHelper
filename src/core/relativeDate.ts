/**
 * Turn «вчера» / «3 часа назад» into a calendar date for Excel (§8.7).
 */

const pad2 = (n: number) => String(n).padStart(2, '0');

export function formatRuDate(d: Date): string {
  return `${pad2(d.getDate())}.${pad2(d.getMonth() + 1)}.${d.getFullYear()}`;
}

const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};

/**
 * If the whole cell is a relative date phrase, return DD.MM.YYYY.
 * Leaves ordinary dates and unrelated text alone (null).
 */
export function resolveRelativeDate(raw: string, now: Date = new Date()): string | null {
  const t = String(raw || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!t) return null;

  // Already a calendar date — leave for the person / Excel.
  if (/^\d{1,2}[./]\d{1,2}([./]\d{2,4})?$/.test(t)) return null;
  if (/^\d{4}-\d{2}-\d{2}/.test(t)) return null;

  const base = startOfDay(now);

  if (/^(сегодня|today)$/i.test(t)) return formatRuDate(base);
  if (/^(вчера|yesterday)$/i.test(t)) {
    const d = new Date(base);
    d.setDate(d.getDate() - 1);
    return formatRuDate(d);
  }
  if (/^(завтра|tomorrow)$/i.test(t)) {
    const d = new Date(base);
    d.setDate(d.getDate() + 1);
    return formatRuDate(d);
  }

  let m = /^(\d+)\s*(мин|минут[аы]?|min|minutes?)\s*назад$/i.exec(t);
  if (m) {
    const d = new Date(now);
    d.setMinutes(d.getMinutes() - Number(m[1]));
    return formatRuDate(startOfDay(d));
  }
  m = /^(\d+)\s*(час|часа|часов|h|hour|hours?)\s*назад$/i.exec(t);
  if (m) {
    const d = new Date(now);
    d.setHours(d.getHours() - Number(m[1]));
    return formatRuDate(startOfDay(d));
  }
  m = /^(\d+)\s*(дн(я|ей|ень)?|day|days?)\s*назад$/i.exec(t);
  if (m) {
    const d = new Date(base);
    d.setDate(d.getDate() - Number(m[1]));
    return formatRuDate(d);
  }
  m = /^(\d+)\s*(нед(ел[яи])?|week|weeks?)\s*назад$/i.exec(t);
  if (m) {
    const d = new Date(base);
    d.setDate(d.getDate() - Number(m[1]) * 7);
    return formatRuDate(d);
  }
  m = /^(\d+)\s*(мес(яц(а|ев)?)?|month|months?)\s*назад$/i.exec(t);
  if (m) {
    const d = new Date(base);
    d.setMonth(d.getMonth() - Number(m[1]));
    return formatRuDate(d);
  }

  return null;
}

/** Replace relative date cells across the grid. */
export function normalizeRelativeDates(
  rows: string[][],
  now: Date = new Date(),
): { rows: string[][]; changed: number } {
  let changed = 0;
  const next = rows.map((row) =>
    row.map((cell) => {
      const resolved = resolveRelativeDate(String(cell ?? ''), now);
      if (resolved == null) return cell;
      changed++;
      return resolved;
    }),
  );
  return { rows: next, changed };
}
