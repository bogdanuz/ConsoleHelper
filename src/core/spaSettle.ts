/**
 * §7.9 SPA / lazy lists: wait until the page stops mutating, then capture.
 * Used by «Дособрать» and scroll-and-collect so we do not snapshot mid-update.
 */

/** Neutral class/id tokens used by common virtual-list libraries (no site names). */
export const SPA_LIST_NAME =
  /(^|[\s_-])(virtual(ized)?|virtuoso|react-window|react-virtual|recycle|infinite[-_]?scroll|lazy[-_]?list|windowed|virtualscroller|virtual-scroller)([\s_-]|$)/i;

export type DomSettleResult = {
  mutations: number;
  elapsedMs: number;
  /** True when we stopped because the quiet window passed. */
  settled: boolean;
};

export type DomSettleOptions = {
  root?: ParentNode;
  /** No mutations for this long → done. */
  quietMs?: number;
  /** Hard stop. */
  timeoutMs?: number;
};

/**
 * Fingerprint of visible row-like text — detect that a SPA recycled / appended rows.
 */
export function snapshotListFingerprint(root: ParentNode = document): string {
  const host =
    root instanceof Document ? root.body || root.documentElement : (root as Element);
  if (!host) return '';
  const nodes = host.querySelectorAll(
    '[role="row"], tr, article, [class*="card" i], [class*="tile" i], figure, li',
  );
  const parts: string[] = [];
  const limit = Math.min(nodes.length, 80);
  for (let i = 0; i < limit; i++) {
    const t = (nodes[i]!.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80).toLowerCase();
    if (t) parts.push(t);
  }
  return `${nodes.length}|${parts.join('¶')}`;
}

export function listFingerprintChanged(before: string, after: string): boolean {
  return Boolean(before) && Boolean(after) && before !== after;
}

/**
 * Wait until MutationObserver is quiet for `quietMs`, or until `timeoutMs`.
 * Resolves even if the page never settles (timeout → settled:false).
 */
export function waitForDomSettle(opts: DomSettleOptions = {}): Promise<DomSettleResult> {
  const quietMs = opts.quietMs ?? 350;
  const timeoutMs = opts.timeoutMs ?? 2000;
  const root = opts.root ?? (typeof document !== 'undefined' ? document : null);
  const started = Date.now();

  return new Promise((resolve) => {
    if (!root || typeof MutationObserver === 'undefined') {
      resolve({ mutations: 0, elapsedMs: 0, settled: true });
      return;
    }

    let mutations = 0;
    let quietTimer: ReturnType<typeof setTimeout> | null = null;
    let done = false;

    const finish = (settled: boolean) => {
      if (done) return;
      done = true;
      if (quietTimer) clearTimeout(quietTimer);
      try {
        observer.disconnect();
      } catch {
        /* ignore */
      }
      resolve({ mutations, elapsedMs: Date.now() - started, settled });
    };

    const bumpQuiet = () => {
      if (quietTimer) clearTimeout(quietTimer);
      quietTimer = setTimeout(() => finish(true), quietMs);
    };

    const observer = new MutationObserver((list) => {
      mutations += list.length;
      bumpQuiet();
    });

    try {
      const target = root instanceof Document ? root.documentElement || root.body : root;
      if (!target) {
        finish(true);
        return;
      }
      observer.observe(target, {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: false,
      });
    } catch {
      finish(true);
      return;
    }

    bumpQuiet();
    setTimeout(() => finish(false), timeoutMs);
  });
}

/**
 * Short Russian tip when SPA chrome is present but ARIA/scroll signals are weak.
 */
export const SPA_LIST_MESSAGE =
  'Похоже на подгружаемый список. Прокрути ленту или нажми «Дособрать с страницы» после паузы — пока страница дорисует строки.';

/**
 * Heuristic: list host named like a virtual/infinite scroller.
 * Complements aria-rowcount / tall scroll-window checks.
 */
export function detectSpaListChrome(root: ParentNode = document): {
  message: string;
  matched: string;
} | null {
  const hosts = root.querySelectorAll('div, section, main, ul, [role="list"], [role="grid"]');
  for (const el of hosts) {
    if (!(el instanceof Element)) continue;
    const names = `${typeof el.className === 'string' ? el.className : ''} ${el.id || ''}`;
    if (!names.trim() || !SPA_LIST_NAME.test(names)) continue;
    const kids = el.querySelectorAll(
      '[role="row"], tr, article, li, [class*="card" i], [class*="item" i]',
    ).length;
    if (kids < 3) continue;
    return { message: SPA_LIST_MESSAGE, matched: names.trim().slice(0, 80) };
  }
  return null;
}

/**
 * Status line after a top-up attempt (for tools / tests).
 */
export function formatTopUpStatus(opts: {
  rows: number;
  cols: number;
  added: number;
  waited: boolean;
  spaHint?: string;
}): string {
  if (opts.added > 0) {
    return `В таблице: ${opts.rows} строк, ${opts.cols} столбцов · дособрали +${opts.added}`;
  }
  const waitNote = opts.waited ? 'подождали подгрузку — ' : '';
  const base = `В таблице: ${opts.rows} строк, ${opts.cols} столбцов · ${waitNote}новых строк на странице нет`;
  return opts.spaHint ? `${base}. ${opts.spaHint}` : base;
}
