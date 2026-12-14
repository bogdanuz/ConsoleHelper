/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import { runPageScript } from '../../src/core/runPageScript';

describe('runPageScript', () => {
  it('runs plain eval when Trusted Types are absent', () => {
    const result = runPageScript('window.__ch_run_probe = 42;');
    expect(result.ok).toBe(true);
    expect(result.method).toBe('eval');
    expect((window as unknown as { __ch_run_probe: number }).__ch_run_probe).toBe(42);
    delete (window as unknown as { __ch_run_probe?: number }).__ch_run_probe;
  });

  it('prefers a Trusted Types script policy when available', () => {
    const createPolicy = vi.fn((_name: string, rules: { createScript: (s: string) => string }) => ({
      createScript: (s: string) => rules.createScript(s),
    }));
    vi.stubGlobal('trustedTypes', { createPolicy });
    const result = runPageScript('window.__ch_tt_probe = 7;');
    expect(result.ok).toBe(true);
    expect(result.method).toMatch(/^trusted-eval:/);
    expect(createPolicy).toHaveBeenCalled();
    expect((window as unknown as { __ch_tt_probe: number }).__ch_tt_probe).toBe(7);
    delete (window as unknown as { __ch_tt_probe?: number }).__ch_tt_probe;
    vi.unstubAllGlobals();
  });

  it('returns empty for blank source', () => {
    expect(runPageScript('')).toEqual({ ok: false, method: 'empty' });
  });
});
