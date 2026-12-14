/**
 * @vitest-environment jsdom
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('bookmark copy failure', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="app"></div>';
    vi.resetModules();
  });

  it('shows the command when the clipboard refuses', async () => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: vi.fn().mockRejectedValue(new Error('denied')) },
    });
    await import('../../src/main');

    const copy = document.querySelector('[data-bookmark-copy]') as HTMLButtonElement;
    copy.click();

    await vi.waitFor(() => {
      expect((document.querySelector('[data-bookmark-error]') as HTMLElement).hidden).toBe(false);
    });
    const fallback = document.querySelector('[data-bookmark-fallback]') as HTMLTextAreaElement;
    expect(fallback.hidden).toBe(false);
    expect(fallback.value).toMatch(/^javascript:/);
    const errorText = (document.querySelector('[data-bookmark-error]') as HTMLElement).textContent || '';
    expect(errorText).toContain('Не удалось скопировать');
    expect(errorText).not.toMatch(/writeText|Failed to execute/i);
  });
});
