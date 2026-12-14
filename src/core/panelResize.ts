export type PanelSize = { width: number; height: number };

export type PanelGeom = PanelSize & { left?: number; top?: number };

export type PanelSizeLimits = {
  minW?: number;
  minH?: number;
  maxW?: number;
  maxH?: number;
};

/** Shared across all sites (not per host). */
export function panelGeomKey(kind: string): string {
  return `ch-panel-geom:${kind}`;
}

/** Older per-host size key — still read as fallback. */
export function panelSizeLegacyKey(kind: string, host: string): string {
  return `ch-panel-size:${kind}:${host}`;
}

/** Keep a panel inside the viewport with a usable minimum. */
export function clampPanelSize(width: number, height: number, limits: PanelSizeLimits = {}): PanelSize {
  const minW = limits.minW ?? 320;
  const minH = limits.minH ?? 200;
  const maxW = limits.maxW ?? Math.max(minW, 1600);
  const maxH = limits.maxH ?? Math.max(minH, 1200);
  const w = Number.isFinite(width) ? width : minW;
  const h = Number.isFinite(height) ? height : minH;
  return {
    width: Math.round(Math.min(maxW, Math.max(minW, w))),
    height: Math.round(Math.min(maxH, Math.max(minH, h))),
  };
}

const VIEWPORT_PAD = 8;

/** Layout viewport size (respects pinch/zoom when visualViewport exists). */
export function layoutViewportSize(
  win: Pick<Window, 'innerWidth' | 'innerHeight'> & { visualViewport?: VisualViewport | null } = globalThis as unknown as Window,
): { width: number; height: number } {
  const vv = win.visualViewport;
  if (vv && vv.width > 0 && vv.height > 0) {
    return { width: vv.width, height: vv.height };
  }
  return {
    width: win.innerWidth > 0 ? win.innerWidth : 1280,
    height: win.innerHeight > 0 ? win.innerHeight : 720,
  };
}

/** Keep enough of the window on screen after a move (title bar reachable). */
export function clampPanelPosition(
  left: number,
  top: number,
  viewport: { width: number; height: number } = { width: 1280, height: 720 },
): { left: number; top: number } {
  const maxLeft = Math.max(VIEWPORT_PAD, viewport.width - 80);
  const maxTop = Math.max(VIEWPORT_PAD, viewport.height - 80);
  const l = Number.isFinite(left) ? left : 16;
  const t = Number.isFinite(top) ? top : 16;
  return {
    left: Math.round(Math.min(maxLeft, Math.max(VIEWPORT_PAD, l))),
    top: Math.round(Math.min(maxTop, Math.max(VIEWPORT_PAD, t))),
  };
}

export type FixedChromeOptions = {
  defaultTop?: number;
  gap?: number;
  maxScan?: number;
};

/**
 * Bottom edge of a site-wide fixed/sticky top bar — keep our panel below it.
 * Skips ConsoleHelper nodes (`[data-ch]`).
 */
export function fixedTopChromeInset(
  doc: Document,
  opts: FixedChromeOptions = {},
): number {
  const defaultTop = opts.defaultTop ?? 16;
  const gap = opts.gap ?? 8;
  const maxScan = opts.maxScan ?? 120;
  const win = doc.defaultView;
  if (!win) return defaultTop;
  const vw = layoutViewportSize(win).width;
  let bottom = 0;
  const nodes = doc.querySelectorAll('header, nav, [role="banner"], body > *');
  let scanned = 0;
  for (const el of nodes) {
    if (scanned++ > maxScan) break;
    if (!(el instanceof Element)) continue;
    if (el.closest('[data-ch]')) continue;
    let pos = '';
    try {
      pos = win.getComputedStyle(el).position;
    } catch {
      continue;
    }
    if (pos !== 'fixed' && pos !== 'sticky') continue;
    const rect = el.getBoundingClientRect();
    if (rect.top > 12 || rect.height < 20 || rect.width < vw * 0.22) continue;
    if (rect.bottom > bottom && rect.top < 160) bottom = rect.bottom;
  }
  if (bottom <= 0) return defaultTop;
  return Math.max(defaultTop, Math.round(bottom + gap));
}

/** Pull the panel back so it fits the visible viewport (zoom / small window). */
export function clampPanelIntoViewport(
  left: number,
  top: number,
  panel: { width: number; height: number },
  viewport: { width: number; height: number } = { width: 1280, height: 720 },
): { left: number; top: number } {
  const pad = VIEWPORT_PAD;
  const pw = Math.max(80, Math.min(panel.width, viewport.width - pad * 2));
  const ph = Math.max(80, Math.min(panel.height, viewport.height - pad * 2));
  const maxLeft = Math.max(pad, viewport.width - pw - pad);
  const maxTop = Math.max(pad, viewport.height - ph - pad);
  const l = Number.isFinite(left) ? left : pad;
  const t = Number.isFinite(top) ? top : pad;
  return {
    left: Math.round(Math.min(maxLeft, Math.max(pad, l))),
    top: Math.round(Math.min(maxTop, Math.max(pad, t))),
  };
}

/** Bottom-right corner drag: grow/shrink from the current size. */
export function resizeFromCorner(
  start: PanelSize,
  dx: number,
  dy: number,
  limits: PanelSizeLimits = {},
): PanelSize {
  return clampPanelSize(start.width + dx, start.height + dy, limits);
}

export function readStoredPanelSize(raw: unknown, limits: PanelSizeLimits = {}): PanelSize | null {
  if (!raw || typeof raw !== 'object') return null;
  const width = Number((raw as { width?: unknown }).width);
  const height = Number((raw as { height?: unknown }).height);
  if (!Number.isFinite(width) || !Number.isFinite(height)) return null;
  return clampPanelSize(width, height, limits);
}

export function readStoredPanelGeom(raw: unknown, limits: PanelSizeLimits = {}): PanelGeom | null {
  const size = readStoredPanelSize(raw, limits);
  if (!size) return null;
  const left = Number((raw as { left?: unknown }).left);
  const top = Number((raw as { top?: unknown }).top);
  if (Number.isFinite(left) && Number.isFinite(top)) {
    return { ...size, left, top };
  }
  return size;
}
