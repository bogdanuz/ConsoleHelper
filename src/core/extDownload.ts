/** Safe file name for chrome.downloads / &lt;a download&gt;. Keeps the ending like `.mp4`. */
export function sanitizeDownloadName(name: string, fallback = 'file', max = 180): string {
  const limit = Math.max(12, Math.floor(Number(max) || 180));
  let clean = String(name || '')
    .normalize('NFC')
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/g, '');
  const extMatch = clean.match(/(\.[A-Za-z0-9]{1,8})$/);
  const ext = extMatch ? extMatch[1]! : '';
  let base = ext ? clean.slice(0, -ext.length) : clean;
  const room = Math.max(1, limit - [...ext].length);
  const chars = [...base];
  if (chars.length > room) {
    base = chars.slice(0, room).join('').trim().replace(/[. ]+$/g, '');
  }
  return (base + ext).trim() || fallback;
}

export function isHttpUrl(url: string): boolean {
  return /^https?:\/\//i.test(String(url || ''));
}

/** Bookmark fetch: try again after a dropped connection or a busy server. Not after 403/404. */
export function shouldRetryBookmarkFetch(
  status: number | null | undefined,
  networkError: boolean,
  failures: number,
): boolean {
  const n = Math.max(0, Math.floor(Number(failures) || 0));
  if (n >= 3) return false;
  if (status === 401 || status === 403 || status === 404) return false;
  if (networkError || status == null) return true;
  return status === 408 || status === 429 || status >= 500;
}

/** Pause before the next bookmark try: 1.5s, then 3s. */
export function bookmarkRetryDelayMs(attemptIndex: number): number {
  const n = Math.max(0, Math.floor(Number(attemptIndex) || 0));
  return Math.min(8000, 1500 * 2 ** n);
}
