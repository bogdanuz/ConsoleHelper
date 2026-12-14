type TtPolicy = { createScript: (s: string) => unknown };
type TtFactory = {
  createPolicy: (name: string, rules: { createScript: (s: string) => string }) => TtPolicy;
};

/**
 * Run a tool/launcher source string in the page (MAIN world).
 * Prefer Trusted Types → eval(trustedScript), then plain eval.
 * Used by the extension inject path; bookmarklet may still use eval only.
 */
export function runPageScript(source: string): { ok: boolean; method: string } {
  const code = String(source || '');
  if (!code) return { ok: false, method: 'empty' };

  const tt = (globalThis as { trustedTypes?: TtFactory }).trustedTypes;
  const names = ['consolehelper', 'ch-consolehelper', 'default'];
  if (tt?.createPolicy) {
    for (const name of names) {
      try {
        const policy = tt.createPolicy(name, {
          createScript: (s: string) => s,
        });
        const trusted = policy.createScript(code);
        // eslint-disable-next-line no-eval
        (0, eval)(trusted as unknown as string);
        return { ok: true, method: 'trusted-eval:' + name };
      } catch {
        /* policy name blocked or eval rejected — try next */
      }
    }
  }

  try {
    // eslint-disable-next-line no-eval
    (0, eval)(code);
    return { ok: true, method: 'eval' };
  } catch {
    return { ok: false, method: 'blocked' };
  }
}
