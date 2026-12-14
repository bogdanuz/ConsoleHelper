/**
 * Values that must stay text in Excel — phones, SKUs, leading zeros (§8.7).
 */

/** True when converting to a number would lose meaning. */
export function looksLikeKeepAsText(raw: string): boolean {
  const t = String(raw ?? '').trim();
  if (!t) return false;

  // Leading zeros (article / postal) — never drop them.
  if (/^0\d{3,}$/.test(t)) return true;

  // Long pure digit id / barcode.
  if (/^\d{10,}$/.test(t)) return true;

  // Phone: +7 … or 8 (xxx) …
  if (/^\+?\d[\d\s\-().]{8,}\d$/.test(t) && t.replace(/\D/g, '').length >= 10) return true;

  // SKU / article with letters and digits (not a plain money amount).
  if (/[A-Za-zА-Яа-я]/.test(t) && /\d/.test(t) && !/[₽$€]/.test(t) && t.length <= 32) {
    if (/^[\wА-Яа-я][\wА-Яа-я.\-/]{2,}$/i.test(t) && !/\s/.test(t)) return true;
  }

  return false;
}
