/**
 * @vitest-environment jsdom
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { consumeFirstTip, isEscKey, resetFirstTips } from '../../src/core/chKeys';
import { clampPanelIntoViewport } from '../../src/core/panelResize';

describe('chKeys', () => {
  let store: Map<string, string>;

  beforeEach(() => {
    store = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, String(value)),
      removeItem: (key: string) => void store.delete(key),
      clear: () => store.clear(),
      get length() {
        return store.size;
      },
      key: (index: number) => [...store.keys()][index] ?? null,
    });
    resetFirstTips();
  });

  afterEach(() => {
    resetFirstTips();
    vi.unstubAllGlobals();
  });

  it('detects Escape in key and code spellings', () => {
    expect(isEscKey({ key: 'Escape' })).toBe(true);
    expect(isEscKey({ key: 'Esc' })).toBe(true);
    expect(isEscKey({ code: 'Escape' })).toBe(true);
    expect(isEscKey({ key: 'Enter' })).toBe(false);
  });

  it('shows a first tip once per tool id', () => {
    expect(consumeFirstTip('media', 'Hello')).toBe('Hello');
    expect(consumeFirstTip('media', 'Hello')).toBe(null);
    expect(store.get('ch-first-tip:media')).toBe('1');
    expect(consumeFirstTip('textdoc', 'Other')).toBe('Other');
  });

  it('resetFirstTips clears one or all', () => {
    consumeFirstTip('a', 'A');
    consumeFirstTip('b', 'B');
    resetFirstTips('a');
    expect(consumeFirstTip('a', 'A')).toBe('A');
    expect(consumeFirstTip('b', 'B')).toBe(null);
    resetFirstTips();
    expect(consumeFirstTip('b', 'B')).toBe('B');
  });
});

describe('clampPanelIntoViewport', () => {
  it('keeps the title bar reachable after a shrink', () => {
    expect(
      clampPanelIntoViewport(900, 700, { width: 400, height: 300 }, { width: 800, height: 600 }),
    ).toEqual({ left: 392, top: 292 });
  });
});
