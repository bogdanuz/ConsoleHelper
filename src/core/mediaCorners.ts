/**
 * §1 / §8.1 media corners: subtitles, iframe tip, URL dedupe, bulk confirm.
 */

const TOKEN_PARAMS =
  /^(token|sig|signature|expires?|exp|hmac|auth|key|policy|key-pair-id|awsaccesskeyid|x-amz-signature|x-amz-credential|x-amz-date|x-amz-expires|x-amz-security-token)$/i;

/** Stable key so the same file with a rotating token is one row. */
export function mediaUrlKey(url: string): string {
  const raw = String(url || '');
  try {
    const u = new URL(raw);
    const drop: string[] = [];
    u.searchParams.forEach((_v, k) => {
      if (TOKEN_PARAMS.test(k)) drop.push(k);
    });
    drop.forEach((k) => u.searchParams.delete(k));
    u.hash = '';
    const path = u.pathname.replace(/\/+$/, '') || '/';
    const q = u.searchParams.toString();
    return `${u.origin}${path}${q ? `?${q}` : ''}`.toLowerCase();
  } catch {
    return raw
      .split('#')[0]
      .replace(/[?&](token|sig|signature|expires?)=[^&]+/gi, '')
      .toLowerCase();
  }
}

export function isSubtitleUrl(url: string): boolean {
  return /\.(vtt|srt)(\?|#|$)/i.test(String(url || ''));
}

/** Same folder / host as the media file — likely matching captions. */
export function findSubtitlesForMedia(
  rows: Array<{ url: string; kind?: string; name?: string }>,
  mediaUrl: string,
): Array<{ url: string; name?: string }> {
  let mediaPath = '';
  let origin = '';
  try {
    const u = new URL(mediaUrl);
    origin = u.origin;
    mediaPath = u.pathname.replace(/\/[^/]*$/, '/');
  } catch {
    return [];
  }
  const out: Array<{ url: string; name?: string }> = [];
  const seen = new Set<string>();
  for (const row of rows || []) {
    if (!row?.url || !isSubtitleUrl(row.url)) continue;
    try {
      const s = new URL(row.url);
      if (s.origin !== origin) continue;
      const dir = s.pathname.replace(/\/[^/]*$/, '/');
      if (dir !== mediaPath) continue;
      const key = mediaUrlKey(row.url);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ url: row.url, name: row.name });
    } catch {
      /* skip */
    }
  }
  return out;
}

export type PagePlayer = {
  el: Element;
  url: string;
  kind: 'video' | 'audio';
  label: string;
};

/**
 * `<video>` / `<audio>` on the page with a usable src (for multi-player pick).
 * Skips nodes inside `skipRoot` (our panel).
 */
export function listPagePlayers(
  doc: ParentNode = document,
  skipRoot?: Element | null,
): PagePlayer[] {
  const out: PagePlayer[] = [];
  const seen = new Set<string>();
  let videoN = 0;
  let audioN = 0;
  doc.querySelectorAll('video, audio').forEach((node) => {
    if (skipRoot && skipRoot.contains(node)) return;
    const el = node as HTMLMediaElement;
    let url = String(el.currentSrc || el.src || '').trim();
    if (!url) {
      const source = el.querySelector('source[src]') as HTMLSourceElement | null;
      url = String(source?.src || '').trim();
    }
    if (!url) return;
    const key = mediaUrlKey(url);
    if (seen.has(key)) return;
    seen.add(key);
    const kind = el.tagName.toLowerCase() === 'audio' ? 'audio' : 'video';
    if (kind === 'video') videoN += 1;
    else audioN += 1;
    out.push({
      el,
      url,
      kind,
      label: kind === 'audio' ? `Звук ${audioN}` : `Ролик ${videoN}`,
    });
  });
  return out;
}

export function formatPlayerPickHint(count: number): string {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  if (n < 2) return '';
  return `На странице ${n} плеера — кликни по нужному (синяя рамка), чтобы оставить его в списке.`;
}

/** Page has iframe players but no direct video/audio src on the parent document. */
export function pageHasIframeOnlyMedia(doc: ParentNode = document): boolean {
  const scope = doc;
  const iframes = scope.querySelectorAll('iframe[src], iframe[data-src]');
  if (!iframes.length) return false;
  const local = scope.querySelectorAll(
    'video[src], video source[src], audio[src], audio source[src], a[href*=".m3u8"], a[href*=".mpd"]',
  );
  return local.length === 0;
}

export const IFRAME_MEDIA_HINT =
  'Ролик, похоже, внутри рамки (iframe). Открой страницу плеера целиком или нажми Play внутри рамки — тогда адрес может появиться в списке.';

export type FrameMediaHit = {
  urls: string[];
  /** Same-site frames we could read. */
  opened: number;
  /** Other-site frames the browser hides. */
  blocked: number;
};

const FRAME_MEDIA_URL = /\.(mp4|m4v|webm|ogv|mov|m3u8|mpd|mp3|m4a|aac|ogg)(\?|#|$)/i;

/**
 * Read video/audio addresses from iframes on the same site.
 * A frame from another site stays closed — the browser does not allow a look inside.
 */
export function collectSameOriginFrameMedia(doc: ParentNode = document, depth = 0): FrameMediaHit {
  const urls: string[] = [];
  const seen = new Set<string>();
  let opened = 0;
  let blocked = 0;
  if (depth > 2) return { urls, opened, blocked };
  const frames = doc.querySelectorAll('iframe');
  frames.forEach((frame) => {
    if (!(frame instanceof HTMLIFrameElement)) return;
    let inner: Document | null = null;
    try {
      inner = frame.contentDocument;
    } catch {
      blocked += 1;
      return;
    }
    if (!inner || inner === doc) {
      blocked += 1;
      return;
    }
    opened += 1;
    inner.querySelectorAll('video, audio, source, a[href]').forEach((node) => {
      const media = node as HTMLMediaElement;
      const link = node as HTMLAnchorElement;
      const raw = String(media.currentSrc || media.src || link.href || '').trim();
      if (!raw || raw === 'about:blank') return;
      if (node.tagName === 'A' && !FRAME_MEDIA_URL.test(raw)) return;
      const key = raw.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      urls.push(raw);
    });
    const nested = collectSameOriginFrameMedia(inner, depth + 1);
    nested.urls.forEach((url) => {
      const key = url.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      urls.push(url);
    });
    opened += nested.opened;
    blocked += nested.blocked;
  });
  return { urls, opened, blocked };
}

/** Confirm when many files OR known total size is large. */
export const BULK_COUNT_WARN = 8;
/** ~80 MB — second confirm for bulk / archive. */
export const BULK_SIZE_WARN_BYTES = 80 * 1024 * 1024;

export function sumKnownMediaBytes(rows: Array<{ size?: number | null | undefined }>): number {
  let sum = 0;
  for (const row of rows || []) {
    const n = Number(row?.size);
    if (Number.isFinite(n) && n > 0) sum += n;
  }
  return sum;
}

/**
 * True when count ≥ threshold (default 8), or known totalBytes ≥ size threshold.
 * Second arg may be a number (legacy count threshold) or an options object.
 */
export function shouldConfirmBulkDownload(
  count: number,
  thresholdOrOpts:
    | number
    | { threshold?: number; totalBytes?: number; sizeThresholdBytes?: number } = BULK_COUNT_WARN,
): boolean {
  if (typeof thresholdOrOpts === 'number') {
    return count >= thresholdOrOpts;
  }
  const threshold = thresholdOrOpts?.threshold ?? BULK_COUNT_WARN;
  if (count >= threshold) return true;
  const bytes = Number(thresholdOrOpts?.totalBytes) || 0;
  const sizeLimit = thresholdOrOpts?.sizeThresholdBytes ?? BULK_SIZE_WARN_BYTES;
  return bytes >= sizeLimit;
}

export function formatBulkConfirm(count: number, totalBytes?: number): string {
  const mb =
    totalBytes && totalBytes > 0
      ? ` (~${Math.max(1, Math.round(totalBytes / (1024 * 1024)))} МБ)`
      : '';
  return `Скачать ${count} файл(ов)${mb}? Это может занять время и место на диске.`;
}

/** Hint for «Скачать с субтитрами». */
export function formatSubtitlePackHint(count: number): string {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  if (n <= 0) return 'Субтитров рядом не нашлось.';
  if (n === 1) return 'Скачает ролик и файл субтитров.';
  return `Скачает ролик и ${n} файла(ов) субтитров.`;
}
