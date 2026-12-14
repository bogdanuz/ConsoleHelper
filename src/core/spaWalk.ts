/**
 * §7.9 / §2 — walk a lazy / SPA showcase list: plan steps, find scroll host,
 * stop when height and list fingerprint stay still.
 * Extension uses a longer «showcase» pace than the bookmark.
 */

import { SPA_LIST_NAME, snapshotListFingerprint } from './spaSettle';

export type SpaWalkPace = 'short' | 'normal' | 'long' | 'showcase';

export type SpaWalkPlan = {
  pace: SpaWalkPace;
  steps: number;
  waitMs: number;
  quietMs: number;
  timeoutMs: number;
  /** Prefer an inner overflow box over the window. */
  preferInnerHost: boolean;
  /** Plain Russian label for the pace menu. */
  label: string;
};

export type SpaWalkStopState = {
  lastHeight: number;
  stableHeightHits: number;
  lastFingerprint: string;
  unchangedFpHits: number;
  stepsWithoutNewRows: number;
};

const ROW_LIKE =
  '[role="row"], tr, article, li, [class*="card" i], [class*="item" i], [class*="tile" i]';

const isScrollableBox = (el: Element): boolean => {
  if (!(el instanceof HTMLElement)) return false;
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
  const sh = el.scrollHeight || 0;
  const ch = el.clientHeight || 0;
  return ch > 40 && sh > ch * 1.4;
};

/**
 * Best inner scroll host for a virtual / infinite list (not the window).
 */
export function findSpaScrollHost(root: ParentNode = document): HTMLElement | null {
  const hosts = root.querySelectorAll(
    'div, section, main, ul, table, [role="grid"], [role="list"], [role="listbox"]',
  );
  let best: HTMLElement | null = null;
  let bestScore = 0;
  for (const el of hosts) {
    if (!(el instanceof HTMLElement) || !isScrollableBox(el)) continue;
    const names = `${typeof el.className === 'string' ? el.className : ''} ${el.id || ''}`;
    const kids = el.querySelectorAll(ROW_LIKE).length;
    if (kids < 2 && !SPA_LIST_NAME.test(names)) continue;
    const ratio = el.scrollHeight / Math.max(1, el.clientHeight);
    let score = kids * 2 + Math.min(40, ratio * 4);
    if (SPA_LIST_NAME.test(names)) score += 30;
    if (score > bestScore) {
      bestScore = score;
      best = el;
    }
  }
  return best;
}

/**
 * Bookmark paces stay light; extension gets longer settle and a «showcase» mode.
 */
export function planSpaWalk(opts: {
  pace: SpaWalkPace;
  ext?: boolean;
}): SpaWalkPlan {
  const ext = Boolean(opts.ext);
  const pace = opts.pace === 'showcase' && !ext ? 'long' : opts.pace;

  if (pace === 'short') {
    return {
      pace: 'short',
      steps: ext ? 18 : 12,
      waitMs: ext ? 320 : 280,
      quietMs: ext ? 320 : 220,
      timeoutMs: ext ? 1200 : 900,
      preferInnerHost: ext,
      label: 'Короткий список',
    };
  }
  if (pace === 'long') {
    return {
      pace: 'long',
      steps: ext ? 160 : 120,
      waitMs: ext ? 420 : 350,
      quietMs: ext ? 400 : 220,
      timeoutMs: ext ? 1600 : 900,
      preferInnerHost: ext,
      label: 'Длинная лента',
    };
  }
  if (pace === 'showcase') {
    return {
      pace: 'showcase',
      steps: 220,
      waitMs: 480,
      quietMs: 550,
      timeoutMs: 2800,
      preferInnerHost: true,
      label: 'Вся витрина (дольше)',
    };
  }
  // normal
  return {
    pace: 'normal',
    steps: ext ? 55 : 40,
    waitMs: ext ? 500 : 450,
    quietMs: ext ? 380 : 220,
    timeoutMs: ext ? 1400 : 900,
    preferInnerHost: ext,
    label: 'Обычная лента',
  };
}

export function scrollHeightOf(host: HTMLElement | Window | Document): number {
  if (host instanceof HTMLElement) return host.scrollHeight || 0;
  if (typeof document !== 'undefined') {
    return Math.max(
      document.documentElement?.scrollHeight || 0,
      document.body?.scrollHeight || 0,
    );
  }
  return 0;
}

/** Scroll one step toward the bottom (window or inner host). */
export function scrollSpaStep(host: HTMLElement | Window, fraction = 0.85): void {
  if (host instanceof HTMLElement) {
    const delta = Math.max(80, Math.floor(host.clientHeight * fraction));
    host.scrollTop = Math.min(host.scrollHeight, host.scrollTop + delta);
    return;
  }
  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    const h = Math.max(
      document.documentElement?.scrollHeight || 0,
      document.body?.scrollHeight || 0,
    );
    window.scrollTo(0, h);
  }
}

export function initialSpaWalkStopState(): SpaWalkStopState {
  return {
    lastHeight: 0,
    stableHeightHits: 0,
    lastFingerprint: '',
    unchangedFpHits: 0,
    stepsWithoutNewRows: 0,
  };
}

/**
 * Decide whether the walk can stop: height stuck + fingerprint stuck,
 * or several steps without new merged rows.
 */
export function updateSpaWalkStop(
  state: SpaWalkStopState,
  opts: {
    height: number;
    fingerprint: string;
    addedRows: number;
    /** How many stable height hits before stop (default 3). */
    heightStableNeed?: number;
    /** How many unchanged fingerprints before stop (default 3). */
    fpStableNeed?: number;
    /** Stop after this many empty merge steps (default 5). */
    emptyNeed?: number;
  },
): { stop: boolean; state: SpaWalkStopState } {
  const heightStableNeed = opts.heightStableNeed ?? 3;
  const fpStableNeed = opts.fpStableNeed ?? 3;
  const emptyNeed = opts.emptyNeed ?? 5;
  const next: SpaWalkStopState = { ...state };

  if (opts.height <= state.lastHeight + 2) next.stableHeightHits += 1;
  else next.stableHeightHits = 0;
  next.lastHeight = opts.height;

  if (opts.fingerprint && state.lastFingerprint && opts.fingerprint === state.lastFingerprint) {
    next.unchangedFpHits += 1;
  } else {
    next.unchangedFpHits = 0;
  }
  next.lastFingerprint = opts.fingerprint || state.lastFingerprint;

  if (opts.addedRows > 0) next.stepsWithoutNewRows = 0;
  else next.stepsWithoutNewRows += 1;

  const heightStuck = next.stableHeightHits >= heightStableNeed;
  const fpStuck = next.unchangedFpHits >= fpStableNeed;
  const emptyStuck = next.stepsWithoutNewRows >= emptyNeed;
  const stop = (heightStuck && fpStuck) || emptyStuck;
  return { stop, state: next };
}

/** Convenience: fingerprint of the current list for stop logic. */
export function spaWalkFingerprint(root: ParentNode = document): string {
  return snapshotListFingerprint(root);
}

export function formatSpaWalkNote(opts: {
  step: number;
  maxSteps: number;
  rows?: number;
  hostKind: 'window' | 'inner';
}): string {
  const where = opts.hostKind === 'inner' ? 'внутри ленты' : 'страницу';
  const rows = opts.rows != null ? ` · строк ${opts.rows}` : '';
  return `Прокрутка ${opts.step}/${opts.maxSteps} (${where})${rows}… Esc — стоп`;
}
