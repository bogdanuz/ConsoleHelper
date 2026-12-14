/**
 * D34 — sequential download queue for the extension (chrome.downloads).
 * Bookmark still prefers zip / one-at-a-time blob saves.
 */

import { sanitizeDownloadName } from './extDownload';

export type QueueItem = {
  url: string;
  filename?: string;
  name?: string;
};

export type QueuePlan = {
  items: Array<{ url: string; filename: string }>;
  skipped: number;
};

export function planExtDownloadQueue(
  rows: QueueItem[],
  opts?: { max?: number },
): QueuePlan {
  const max = opts?.max ?? 40;
  const items: Array<{ url: string; filename: string }> = [];
  let skipped = 0;
  const seen = new Set<string>();
  for (const row of rows || []) {
    const url = String(row?.url || '');
    if (!/^https?:\/\//i.test(url)) {
      skipped += 1;
      continue;
    }
    if (seen.has(url)) {
      skipped += 1;
      continue;
    }
    seen.add(url);
    const filename = sanitizeDownloadName(row.filename || row.name || 'file');
    items.push({ url, filename });
    if (items.length >= max) break;
  }
  return { items, skipped };
}

export function formatQueueProgress(opts: {
  done: number;
  total: number;
  failed: number;
  currentName?: string;
}): string {
  const { done, total, failed, currentName } = opts;
  if (total <= 0) return 'Очередь пуста.';
  if (done >= total) {
    return failed
      ? `Готово: ${total - failed} в загрузки, не вышло: ${failed}.`
      : `Готово: ${total} файл(ов) в папке «Загрузки».`;
  }
  const cur = currentName ? ` · ${currentName}` : '';
  return `В загрузки: ${done + 1} из ${total}${cur}`;
}

/** Copy a queue into the extension. The page can close; these rows stay. */
export function acceptDownloadQueue(
  items: Array<{ url?: string; filename?: string }>,
): Array<{ url: string; filename: string }> {
  const out: Array<{ url: string; filename: string }> = [];
  for (const item of items || []) {
    const url = String(item?.url || '');
    if (!/^https?:\/\//i.test(url)) continue;
    out.push({ url, filename: sanitizeDownloadName(item?.filename || 'file') });
    if (out.length >= 40) break;
  }
  return out;
}

export const QUEUE_SURVIVES_TAB =
  'Очередь ушла в расширение. Вкладку можно закрыть — загрузки продолжатся.';

export function formatQueueButtonLabel(count: number): string {
  if (count <= 0) return 'В загрузки браузера';
  return `В загрузки браузера (${count})`;
}

/** How many times we ask the browser to resume after a network drop. */
export const DOWNLOAD_RETRY_MAX = 3;

const RETRY_ERRORS =
  /NETWORK_FAILED|NETWORK_DISCONNECTED|NETWORK_TIMEOUT|SERVER_FAILED|FILE_TRANSIENT_ERROR/i;
const NO_RETRY = /USER_CANCELED|USER_SHUTDOWN|CRASH/i;

/**
 * True when an interrupted chrome.downloads job looks like a dropped connection,
 * not a person pressing Cancel.
 */
export function shouldRetryInterruptedDownload(error: string | undefined, attempts: number): boolean {
  const tried = Math.max(0, Math.floor(Number(attempts) || 0));
  if (tried >= DOWNLOAD_RETRY_MAX) return false;
  const err = String(error || '').trim();
  if (!err) return false;
  if (NO_RETRY.test(err)) return false;
  return RETRY_ERRORS.test(err);
}

/** Pause before resume: 1.5s, then 3s, then 6s. */
export function retryDelayMs(attemptIndex: number): number {
  const n = Math.max(0, Math.floor(Number(attemptIndex) || 0));
  return Math.min(8000, 1500 * 2 ** n);
}
