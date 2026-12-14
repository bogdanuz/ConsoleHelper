/**
 * §2.3 — extension path for screenshots via chrome.tabs.captureVisibleTab.
 * Bookmark keeps html2canvas; extension prefers the sharper tab capture.
 */

export const EXT_CAPTURE_REQ = 'ch-ext-capture-visible';
export const EXT_CAPTURE_RES = 'ch-ext-capture-visible-result';

export type ExtCaptureRequest = {
  type: typeof EXT_CAPTURE_REQ;
  id: string;
};

export type ExtCaptureResult = {
  type: typeof EXT_CAPTURE_RES;
  id: string;
  ok: boolean;
  dataUrl?: string;
  error?: string;
};

export function makeExtCaptureRequest(id: string): ExtCaptureRequest {
  return { type: EXT_CAPTURE_REQ, id };
}

/** Crop math: map CSS viewport box → natural image pixels. */
export function viewportCropPixels(
  naturalW: number,
  naturalH: number,
  viewW: number,
  viewH: number,
  box: { x: number; y: number; w: number; h: number },
): { sx: number; sy: number; sw: number; sh: number } {
  const vw = Math.max(1, viewW);
  const vh = Math.max(1, viewH);
  const scaleX = naturalW / vw;
  const scaleY = naturalH / vh;
  const sx = Math.max(0, Math.round(box.x * scaleX));
  const sy = Math.max(0, Math.round(box.y * scaleY));
  const sw = Math.max(1, Math.min(naturalW - sx, Math.round(box.w * scaleX)));
  const sh = Math.max(1, Math.min(naturalH - sy, Math.round(box.h * scaleY)));
  return { sx, sy, sw, sh };
}

export function extCaptureFileName(kind: 'visible' | 'area', now = Date.now()): string {
  return kind === 'visible'
    ? `screenshot-visible-${now}.png`
    : `screenshot-area-${now}.png`;
}
