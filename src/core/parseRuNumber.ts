/** "74%" stays a percent, not the bare number 74. */
export function isPercentText(raw: string): boolean {
  return /^\s*-?[\d\s]+(?:[.,]\d+)?\s*%\s*$/.test(String(raw || ''));
}

/**
 * Parse Russian-formatted money/number: "12 763,50" / "от 1 000 ₽" / "—" → number | null.
 * Ranges use the lower bound. Percents stay null.
 */
export function parseRuNumber(raw: string): number | null {
  const s = raw.trim();
  if (!s || s === '—' || s === '-' || s === '–' || isPercentText(s)) return null;

  // «от 1 000» / from / ≈
  let body = s.replace(/^(от|from|≈|~)\s+/i, '');

  const cleanAmount = (piece: string): number | null => {
    const cleaned = piece
      // ordinary / NBSP / thin / narrow NBSP thousand separators
      .replace(/[\s\u00a0\u202f\u2009\u2007]/g, '')
      .replace(/₽/g, '')
      .replace(/\$/g, '')
      .replace(/€/g, '')
      .replace(/£/g, '')
      .replace(/%/g, '')
      .replace(/руб\.?|р\.|usd|eur|gbp|долл\.?/gi, '')
      .replace(/,/g, '.');
    if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  };

  // Range → lower bound (1 000 – 2 000)
  const range = /^(\d[\d\s\u00a0.,]*)\s*[–—−-]\s*(\d[\d\s\u00a0.,]*)/.exec(body);
  if (range) {
    const left = cleanAmount(range[1]!);
    const right = cleanAmount(range[2]!);
    if (left != null && right != null) return Math.min(left, right);
  }

  return cleanAmount(body);
}

export function isZeroish(raw: string): boolean {
  const n = parseRuNumber(raw);
  if (n === null) {
    const t = raw.trim();
    return t === '' || t === '—' || t === '-' || t === '–' || t === '0';
  }
  return n === 0;
}

/** Short code / project id under a title line */
export function looksLikeId(text: string): boolean {
  const t = text.trim();
  if (!t || t.length > 64) return false;
  if (/\s{2,}/.test(t) && t.length > 40) return false;
  // money / plain metrics are not ids
  if (parseRuNumber(t) !== null) return false;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t)) {
    return true;
  }
  return (
    /^[A-ZА-Я]{1,6}[-_]\d[\w.-]*$/i.test(t) ||
    /^[A-Z]{2,}[-_]\d[\w.-]*$/i.test(t) ||
    /^[A-ZА-Я]{2,8}\d{2,8}([.-][\w.-]+)?$/i.test(t) ||
    (/^\d{2,}([-_]\d+){1,4}$/.test(t) && t.length <= 32)
  );
}

/** Title-like first cell (not an id / not a bare number) */
export function looksLikeTitle(text: string): boolean {
  const t = text.trim();
  if (!t || looksLikeId(t)) return false;
  if (parseRuNumber(t) !== null) return false;
  return t.length >= 3 && /[A-Za-zА-Яа-я]/.test(t);
}

/**
 * Forum nick / handle: one token, not a sentence title and not a product code.
 * Used to lift «автор» under a topic into the same Excel row.
 * Rejects ALLCAPS labels (CAPEX) and plain words (Budget).
 */
export function looksLikeAuthorToken(text: string): boolean {
  const t = String(text ?? '').trim();
  if (!t || t.length < 2 || t.length > 32) return false;
  if (parseRuNumber(t) !== null) return false;
  if (/\s/.test(t)) return false;
  if (/^@[\w.-]{2,30}$/i.test(t)) return true;
  // Nick-shaped codes (Bob_42) count as author, not product id here
  if (looksLikeId(t) && /[A-Za-zА-Яа-яёЁ]/.test(t) && t.length <= 24) return true;
  if (looksLikeId(t)) return false;
  if (!/^[\wА-Яа-яёЁ][\wА-Яа-яёЁ._-]{1,31}$/u.test(t)) return false;
  if (!/[A-Za-zА-Яа-яёЁ]/.test(t)) return false;
  if (/^[A-ZА-ЯЁ]{2,12}$/u.test(t)) return false;
  if (/[0-9._-]/.test(t)) return true;
  if (/[a-zа-яё][A-ZА-ЯЁ]/u.test(t)) return true;
  return false;
}
