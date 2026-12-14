/**
 * Honest warning when the page only keeps a slice of rows in the DOM
 * (virtualized / windowed list). §8.7 / §7.9
 */
import { SPA_LIST_MESSAGE, detectSpaListChrome } from './spaSettle';

export type VirtualListSignal = {
  /** How many row-like nodes are in the DOM now. */
  visibleRows: number;
  /** Declared or estimated full length, when known. */
  suggestedTotal: number | null;
  reason: 'aria-rowcount' | 'scroll-window' | 'spa-chrome';
  /** One plain Russian sentence for the status / tip. */
  message: string;
};

export const VIRTUAL_LIST_MESSAGE =
  'На экране только часть списка (виртуальная лента). Нажми «Прокрутить и собрать» или «Дособрать с страницы» — иначе в файле будет неполно';

const ROW_SEL = '[role="row"], tr';

const parseCount = (raw: string | null): number | null => {
  if (raw == null || raw === '') return null;
  const n = Number(String(raw).replace(/\s/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
};

const countRowsIn = (root: Element): number => {
  const rows = root.querySelectorAll(ROW_SEL);
  if (rows.length) return rows.length;
  const kids = [...root.children].filter((el) => el instanceof Element) as Element[];
  return kids.filter((el) => {
    const role = (el.getAttribute('role') || '').toLowerCase();
    if (role === 'presentation' || role === 'none') return false;
    if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'TEMPLATE') return false;
    return true;
  }).length;
};

/**
 * aria-rowcount / aria-setsize say «thousands», but the DOM only has a window of rows.
 */
export function detectAriaVirtualList(root: ParentNode = document): VirtualListSignal | null {
  const hosts = root.querySelectorAll(
    '[aria-rowcount], [role="grid"], [role="treegrid"], [role="table"], [role="listbox"]',
  );
  for (const el of hosts) {
    const declared =
      parseCount(el.getAttribute('aria-rowcount')) ??
      (() => {
        const sizes = [...el.querySelectorAll('[aria-setsize]')]
          .map((node) => parseCount(node.getAttribute('aria-setsize')))
          .filter((n): n is number => n != null);
        return sizes.length ? Math.max(...sizes) : null;
      })();
    if (declared == null || declared < 40) continue;
    const visible = countRowsIn(el);
    if (visible < 2 || visible > 80) continue;
    if (declared < visible * 3) continue;
    return {
      visibleRows: visible,
      suggestedTotal: declared,
      reason: 'aria-rowcount',
      message: VIRTUAL_LIST_MESSAGE,
    };
  }
  return null;
}

const isScrollable = (el: Element): boolean => {
  const view = el.ownerDocument?.defaultView;
  let overflowY = '';
  if (view) {
    try {
      overflowY = view.getComputedStyle(el).overflowY || '';
    } catch {
      overflowY = '';
    }
  }
  if (!overflowY) {
    const style = el.getAttribute('style') || '';
    const m = /overflow(?:-y)?\s*:\s*([^;]+)/i.exec(style);
    overflowY = m?.[1]?.trim() || '';
  }
  if (!/(auto|scroll|overlay)/i.test(overflowY)) return false;
  const htmlEl = el as HTMLElement;
  const sh = htmlEl.scrollHeight || 0;
  const ch = htmlEl.clientHeight || 0;
  return ch > 40 && sh > ch * 2.2;
};

/**
 * Tall scroll box with few row nodes → the rest exists only after scroll / recycle.
 */
export function detectScrollVirtualList(root: ParentNode = document): VirtualListSignal | null {
  const candidates = root.querySelectorAll('div, section, main, ul, table, [role="grid"], [role="listbox"]');
  let best: VirtualListSignal | null = null;
  for (const el of candidates) {
    if (!(el instanceof HTMLElement)) continue;
    if (!isScrollable(el)) continue;
    const visible = countRowsIn(el);
    if (visible < 3 || visible > 60) continue;
    const heights: number[] = [];
    el.querySelectorAll(ROW_SEL).forEach((row) => {
      const h = (row as HTMLElement).getBoundingClientRect?.().height || (row as HTMLElement).offsetHeight || 0;
      if (h >= 12 && h <= 200) heights.push(h);
    });
    if (!heights.length) {
      [...el.children].slice(0, 12).forEach((child) => {
        const h =
          (child as HTMLElement).getBoundingClientRect?.().height || (child as HTMLElement).offsetHeight || 0;
        if (h >= 12 && h <= 200) heights.push(h);
      });
    }
    if (!heights.length) continue;
    heights.sort((a, b) => a - b);
    const mid = heights[Math.floor(heights.length / 2)] || 32;
    const estimated = Math.floor(el.scrollHeight / mid);
    if (estimated < 40 || estimated < visible * 3) continue;
    const signal: VirtualListSignal = {
      visibleRows: visible,
      suggestedTotal: estimated,
      reason: 'scroll-window',
      message: VIRTUAL_LIST_MESSAGE,
    };
    if (!best || (signal.suggestedTotal || 0) > (best.suggestedTotal || 0)) best = signal;
  }
  return best;
}

/**
 * Virtual-list library chrome (class/id tokens) when ARIA/scroll are silent.
 */
export function detectSpaChromeVirtualList(root: ParentNode = document): VirtualListSignal | null {
  const hit = detectSpaListChrome(root);
  if (!hit) return null;
  return {
    visibleRows: 0,
    suggestedTotal: null,
    reason: 'spa-chrome',
    message: hit.message || SPA_LIST_MESSAGE,
  };
}

/** First matching signal (ARIA → scroll window → SPA chrome names). */
export function detectVirtualList(root: ParentNode = document): VirtualListSignal | null {
  return detectAriaVirtualList(root) || detectScrollVirtualList(root) || detectSpaChromeVirtualList(root);
}
