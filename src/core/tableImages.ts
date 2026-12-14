/**
 * §7.11 — meaningful product photos in a data table.
 * Bookmark path: URL column + preview + hyperlink (no heavy embeds).
 */

const JUNK_PICTURE =
  /(pixel|spacer|tracking|1x1|blank\.gif|counter|beacon|favicon|sprite|badge|icon[_-]?\d)/i;

/** Resolve lazy / current src from an <img>. */
export function resolveImageSrc(img: Element, baseHref?: string): string | null {
  const el = img as HTMLImageElement;
  const lazy =
    el.getAttribute('data-src') ||
    el.getAttribute('data-lazy-src') ||
    el.getAttribute('data-original') ||
    el.getAttribute('data-url') ||
    '';
  const current = el.currentSrc || el.getAttribute('src') || '';
  let src = current;
  if (lazy && (!current || (current.startsWith('data:') && current.length < 200))) {
    try {
      src = new URL(lazy, baseHref || el.baseURI || 'https://example.com').href;
    } catch {
      src = lazy;
    }
  }
  if (!src) return null;
  if (src.startsWith('data:') && !/^data:image\//i.test(src)) return null;
  if (src.startsWith('data:') && src.length < 80) return null;
  return src;
}

/** Drop tiny icons, tracking pixels, and site chrome pictures. */
export function isMeaningfulTableImage(src: string, width?: number, height?: number): boolean {
  const url = String(src || '').trim();
  if (!url) return false;
  if (JUNK_PICTURE.test(url)) return false;
  if (/\.ico(\?|#|$)/i.test(url)) return false;
  if (/\.svg(\?|#|$)/i.test(url) && (!width || width < 96) && (!height || height < 96)) return false;
  if (width && height && width > 0 && height > 0 && width <= 48 && height <= 48) return false;
  return true;
}

/**
 * Prefer a larger variant when the address looks like a thumbnail
 * (-150x150, ?w=200). Same address if nothing to strip.
 */
export function preferLargerTableImageUrl(url: string): string {
  try {
    const parsed = new URL(url, 'https://example.com');
    parsed.pathname = parsed.pathname
      .replace(/-\d{2,4}x\d{2,4}(?=\.)/i, '')
      .replace(/_(?:thumb|small|medium|preview)(?=\.)/i, '');
    ['w', 'h', 'width', 'height', 'resize', 'size', 'fit'].forEach((key) => parsed.searchParams.delete(key));
    return parsed.href;
  } catch {
    return url;
  }
}

/** Largest meaningful <img> inside a row / card. */
export function pickBestImageIn(root: Element, baseHref?: string): string | null {
  const imgs = [...root.querySelectorAll('img')];
  let best: { src: string; area: number } | null = null;
  for (const img of imgs) {
    const raw = resolveImageSrc(img, baseHref);
    if (!raw) continue;
    const el = img as HTMLImageElement;
    const width = el.naturalWidth || Number(el.getAttribute('width')) || 0;
    const height = el.naturalHeight || Number(el.getAttribute('height')) || 0;
    if (!isMeaningfulTableImage(raw, width, height)) continue;
    const src = preferLargerTableImageUrl(raw);
    const area = Math.max(1, width || 120) * Math.max(1, height || 120);
    if (!best || area > best.area) best = { src, area };
  }
  return best?.src || null;
}

/** Cell text that is an http(s) picture address. */
export function looksLikeImageUrl(text: string): boolean {
  const t = String(text || '').trim();
  if (!/^https?:\/\//i.test(t)) return false;
  if (/\.(jpe?g|png|webp|gif|avif|bmp)(\?|#|$)/i.test(t)) return true;
  if (/\/(image|images|img|photo|photos|thumb|thumbs|media|cdn)\//i.test(t)) return true;
  return false;
}

/**
 * Prepend a «Фото» column. Aligns when a header row was added
 * (`rows.length === sourceLen + 1`).
 */
export function attachPhotoColumn(
  rows: string[][],
  photos: (string | null | undefined)[],
  sourceLen: number,
): string[][] {
  if (!rows.length) return rows;
  let urls: (string | null)[] = photos.map((p) => (p ? String(p) : null));
  if (rows.length === sourceLen + 1 && photos.length === sourceLen) {
    urls = [null, ...urls];
  }
  while (urls.length < rows.length) urls.push(null);
  urls = urls.slice(0, rows.length);
  if (!urls.some((u) => u)) return rows;
  return rows.map((row, i) => {
    const label = i === 0 && !urls[i] ? 'Фото' : urls[i] || '';
    return [label, ...row];
  });
}
