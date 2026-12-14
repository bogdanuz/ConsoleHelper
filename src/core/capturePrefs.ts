/** Shared prefs for «Таблица с экрана» (§7.10). One key for all sites. */

export type CapturePrefs = {
  /** Clear ads / widgets / pagination chrome in cells */
  scrubJunk: boolean;
  /** Strip thousand spaces so Excel sees numbers */
  pricesAsNumbers: boolean;
  /** §7.11: add a «Фото» column with links to product pictures */
  includeImages: boolean;
  /**
   * Remembered capture path: false = only what is on screen now (viewport);
   * true = scroll the list and merge rows.
   */
  scrollCollect: boolean;
};

export type CaptureBox = { x1: number; y1: number; x2: number; y2: number };

export const CAPTURE_PREFS_KEY = 'ch-capture-prefs';

export function defaultCapturePrefs(): CapturePrefs {
  return { scrubJunk: true, pricesAsNumbers: true, includeImages: false, scrollCollect: false };
}

export function readCapturePrefs(raw: unknown): CapturePrefs {
  const base = defaultCapturePrefs();
  if (!raw || typeof raw !== 'object') return base;
  const obj = raw as {
    scrubJunk?: unknown;
    pricesAsNumbers?: unknown;
    includeImages?: unknown;
    scrollCollect?: unknown;
  };
  return {
    scrubJunk: obj.scrubJunk !== false,
    pricesAsNumbers: obj.pricesAsNumbers === undefined ? base.pricesAsNumbers : !!obj.pricesAsNumbers,
    includeImages: !!obj.includeImages,
    scrollCollect: !!obj.scrollCollect,
  };
}

export function toggleCapturePref(prefs: CapturePrefs, key: keyof CapturePrefs): CapturePrefs {
  return { ...prefs, [key]: !prefs[key] };
}

/** Document-space box for the current browser window (what the person sees). */
export function viewportCaptureBox(view: {
  scrollX?: number;
  scrollY?: number;
  innerWidth?: number;
  innerHeight?: number;
}): CaptureBox {
  const x1 = Number(view.scrollX) || 0;
  const y1 = Number(view.scrollY) || 0;
  const w = Math.max(1, Number(view.innerWidth) || 1);
  const h = Math.max(1, Number(view.innerHeight) || 1);
  return { x1, y1, x2: x1 + w, y2: y1 + h };
}

export function scrollCollectToggleLabel(scrollCollect: boolean): string {
  return scrollCollect ? 'Запомнили прокрутку' : 'Запомнили видимое';
}

export function scrollCollectToggleTitle(scrollCollect: boolean): string {
  return scrollCollect
    ? 'Запомнили: список докручивать. Нажми — снимать только то, что сейчас на экране.'
    : 'Запомнили: только то, что сейчас на экране. Нажми — крутить ленту и склеивать строки.';
}
