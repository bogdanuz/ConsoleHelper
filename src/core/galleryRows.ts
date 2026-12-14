/**
 * §7.8 / §7.9 — gallery page → flat rows for Excel.
 * One picture (with caption) = one row. Neutral heuristics only.
 */
import { pickBestImageIn, resolveImageSrc, preferLargerTableImageUrl } from './tableImages';

const CHROME =
  /^(script|style|noscript|svg|template|button|input|select|textarea|iframe|canvas|video|audio)$/i;

export type GalleryCapture = {
  rows: string[][];
  photos: (string | null)[];
};

function flatText(el: Element): string {
  return (el.textContent || '').replace(/\s+/g, ' ').trim();
}

function captionNear(img: Element): string {
  const figure = img.closest('figure');
  if (figure) {
    const cap = figure.querySelector('figcaption');
    if (cap) {
      const t = flatText(cap);
      if (t) return t;
    }
  }
  const el = img as HTMLImageElement;
  const alt = (el.getAttribute('alt') || '').trim();
  if (alt && !/^image$/i.test(alt)) return alt;
  const title = (el.getAttribute('title') || '').trim();
  if (title) return title;
  const labeled =
    img.parentElement?.querySelector('.caption, .title, [class*="caption" i], [class*="title" i]') ||
    img.nextElementSibling;
  if (labeled && labeled !== img) {
    const t = flatText(labeled);
    if (t && t.length < 200) return t;
  }
  return '';
}

function galleryImageSrc(img: Element, baseHref?: string): string | null {
  const raw = resolveImageSrc(img, baseHref);
  if (raw) {
    if (raw.startsWith('data:image/')) return raw;
    return preferLargerTableImageUrl(raw);
  }
  // Tiny demo / placeholder data-URLs are rejected by resolveImageSrc length check —
  // gallery still wants a row if there is a caption.
  const attr = (img.getAttribute('src') || '').trim();
  if (/^data:image\//i.test(attr)) return attr;
  return null;
}

/**
 * Build rows from a gallery-like root: figure blocks or repeated img+caption.
 * Returns null when fewer than `minItems` pictures.
 */
export function rowsFromGallery(
  root: Element,
  minItems = 4,
  baseHref?: string,
): GalleryCapture | null {
  if (root.querySelector('table, [role="grid"], [role="table"]')) return null;

  const items: { caption: string; src: string | null }[] = [];

  const figures = [...root.querySelectorAll('figure')].filter(
    (fig) => fig.querySelector('img') && !fig.closest('nav, aside, [role="navigation"]'),
  );
  if (figures.length >= minItems) {
    for (const fig of figures) {
      const img = fig.querySelector('img');
      if (!img) continue;
      const src = galleryImageSrc(img, baseHref) || pickBestImageIn(fig, baseHref);
      const caption = captionNear(img) || flatText(fig.querySelector('figcaption') || fig).slice(0, 200);
      if (!src && !caption) continue;
      items.push({ caption: caption || `Картинка ${items.length + 1}`, src });
    }
  } else {
    // Repeated children each holding one image (div/li tiles).
    const kids = [...root.children].filter((c) => c instanceof Element && !CHROME.test(c.tagName)) as Element[];
    const withImg = kids.filter((c) => c.querySelector('img'));
    if (withImg.length >= minItems && withImg.length / Math.max(1, kids.length) >= 0.6) {
      for (const tile of withImg) {
        const img = tile.querySelector('img');
        if (!img) continue;
        const src = galleryImageSrc(img, baseHref) || pickBestImageIn(tile, baseHref);
        const caption = captionNear(img) || flatText(tile).replace(/\s+/g, ' ').trim().slice(0, 200);
        if (!src && !caption) continue;
        // Drop tiles that are mostly long prose (not a gallery tile).
        if (caption.length > 160 && !src) continue;
        items.push({
          caption: caption || `Картинка ${items.length + 1}`,
          src,
        });
      }
    } else {
      const imgs = [...root.querySelectorAll('img')].filter(
        (img) => !img.closest('nav, aside, [role="navigation"], [data-ch], [data-tx], [data-tp]'),
      );
      if (imgs.length < minItems) return null;
      for (const img of imgs) {
        const src = galleryImageSrc(img, baseHref);
        if (!src) continue;
        const caption = captionNear(img) || `Картинка ${items.length + 1}`;
        items.push({ caption, src });
      }
    }
  }

  if (items.length < minItems) return null;

  const header = ['Подпись', 'Фото'];
  const rows = [header, ...items.map((it) => [it.caption, it.src || ''])];
  const photos = [null, ...items.map((it) => it.src)];
  return { rows, photos };
}
