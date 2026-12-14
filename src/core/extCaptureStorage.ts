/**
 * §2 / §7.10 — when the Chromium extension is present, remember capture
 * toggles in chrome.storage (all sites), not only page localStorage.
 */
import { CAPTURE_PREFS_KEY, defaultCapturePrefs, readCapturePrefs, type CapturePrefs } from './capturePrefs';

export const EXT_STORAGE_REQ = 'ch-ext-storage';
export const EXT_STORAGE_RES = 'ch-ext-storage-result';

export type ExtStorageRequest = {
  type: typeof EXT_STORAGE_REQ;
  id: string;
  op: 'get' | 'set';
  key: string;
  value?: unknown;
};

export type ExtStorageResult = {
  type: typeof EXT_STORAGE_RES;
  id: string;
  ok: boolean;
  value?: unknown;
  error?: string;
};

export function capturePrefsStorageKey(): string {
  return CAPTURE_PREFS_KEY;
}

export function makeExtStorageGet(id: string, key = CAPTURE_PREFS_KEY): ExtStorageRequest {
  return { type: EXT_STORAGE_REQ, id, op: 'get', key };
}

export function makeExtStorageSet(
  id: string,
  value: CapturePrefs,
  key = CAPTURE_PREFS_KEY,
): ExtStorageRequest {
  return { type: EXT_STORAGE_REQ, id, op: 'set', key, value };
}

/** Parse a storage result into CapturePrefs (or defaults). */
export function prefsFromExtStorageResult(msg: ExtStorageResult | null | undefined): CapturePrefs {
  if (!msg || !msg.ok) return defaultCapturePrefs();
  return readCapturePrefs(msg.value);
}

/** Settle timings: a bit longer under the extension (SPA pages). */
export function spaSettleTiming(fromExtension: boolean): { quietMs: number; timeoutMs: number } {
  return fromExtension
    ? { quietMs: 500, timeoutMs: 3000 }
    : { quietMs: 350, timeoutMs: 2000 };
}
