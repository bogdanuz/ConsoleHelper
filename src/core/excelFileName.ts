/**
 * Excel / table download names from the page title + local date.
 */

/** Strip characters Windows and browsers reject in download names. */
export function safeDownloadName(title: string, fallback = 'файл'): string {
  const clean = String(title || '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
    .trim();
  return clean || fallback;
}

/** Local stamp: 20261213-1814 */
export function excelStamp(when: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${when.getFullYear()}${pad(when.getMonth() + 1)}${pad(when.getDate())}` +
    `-${pad(when.getHours())}${pad(when.getMinutes())}`
  );
}

/**
 * e.g. «Демо таблица_20261213-1814.xlsx»
 * Title comes from document.title (or a fallback).
 */
export function excelFileName(
  title: string,
  opts?: { when?: Date; fallback?: string; ext?: string },
): string {
  const base = safeDownloadName(title, opts?.fallback ?? 'таблица');
  const ext = String(opts?.ext || 'xlsx').replace(/^\./, '');
  return `${base}_${excelStamp(opts?.when)}.${ext}`;
}
