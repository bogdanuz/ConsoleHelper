/**
 * Shared ConsoleHelper palette + starter panel shell (PLAN §7.5 / §10).
 * Bookmark tools inject the same CSS via #ch-tokens.
 */

/** Title → status → actions → content → footer (В меню / Закрыть). */
export const CH_PANEL_SHELL_CSS = `
.ch-panel{
  position:fixed;right:16px;top:16px;pointer-events:auto;
  background:var(--ch-bg,#171a1f);color:var(--ch-text,#e8eaed);
  border:1px solid var(--ch-line,#2a3038);border-radius:var(--ch-radius,10px);
  padding:12px;box-shadow:var(--ch-shadow,0 12px 40px rgba(0,0,0,.55),0 0 0 1px rgba(0,0,0,.35));
  display:flex;flex-direction:column;gap:8px;
  min-width:min(280px,calc(100vw - 32px));max-width:min(340px,calc(100vw - 32px));
  max-height:calc(100vh - 32px);overflow:hidden;
  font:14px/1.4 var(--ch-font,system-ui,sans-serif);z-index:2147483647;box-sizing:border-box;
  isolation:isolate
}
.ch-panel-title{font-weight:600;font-size:14px;line-height:1.3;cursor:move;flex-shrink:0}
.ch-panel-status{font-size:13px;color:var(--ch-muted,#9aa0a6);min-height:1.2em;overflow-wrap:anywhere;flex-shrink:0}
.ch-panel-actions{display:flex;flex-direction:column;gap:6px;flex-shrink:0;overflow:auto;min-height:0}
.ch-panel-footer{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px;flex-shrink:0}
.ch-panel-progress{height:8px;border-radius:999px;background:var(--ch-line,#2a3038);overflow:hidden;visibility:hidden;flex-shrink:0}
.ch-panel-tip{font-size:11px;color:var(--ch-muted,#9aa0a6);line-height:1.35}
.ch-panel-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.ch-panel-wide{min-width:360px;max-width:min(560px,92vw);width:min(560px,92vw);max-height:80vh}
.ch-panel-studio{width:min(92vw,960px);height:min(86vh,720px);max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);min-width:min(420px,92vw)}
.ch-panel-body{flex:1;overflow:hidden;display:flex;flex-direction:column;min-height:0}
.ch-btn{pointer-events:auto;cursor:pointer;border:0;border-radius:8px;padding:8px 12px;color:var(--ch-text,#e8eaed);background:var(--ch-surface,#1e232b);font:600 13px var(--ch-font,system-ui,sans-serif);margin:0;min-height:32px;min-width:32px;box-sizing:border-box;text-align:left}
.ch-btn:hover{filter:brightness(1.08)}
.ch-btn:active{filter:brightness(0.95)}
.ch-btn:disabled,.ch-btn[aria-disabled="true"]{opacity:.45;cursor:not-allowed;filter:none}
@keyframes ch-busy-pulse{0%,100%{opacity:1}50%{opacity:.45}}.ch-btn[aria-busy="true"]{cursor:wait;animation:ch-busy-pulse 1s ease-in-out infinite}
.ch-btn-primary{background:var(--ch-primary,#3d8bff);color:#fff}
.ch-btn-success{background:var(--ch-success,#1a7f37);color:#fff}
.ch-btn-danger{background:var(--ch-danger,#a00);color:#fff}
.ch-btn-block{display:block;width:100%}
.ch-status-ok{color:#3dd68c}
.ch-status-err{color:#f07178}
.ch-panel,.ch-ui{color-scheme:dark}
.ch-panel .ch-btn,.ch-ui .ch-btn{color:#e8eaed !important;background-color:#1e232b !important;-webkit-text-fill-color:#e8eaed;border:1px solid #5c6778}
.ch-panel .ch-btn-primary,.ch-ui .ch-btn-primary{color:#fff !important;background-color:#1558c0 !important;-webkit-text-fill-color:#fff;border-color:#1558c0}
.ch-panel .ch-btn-success,.ch-ui .ch-btn-success{color:#fff !important;background-color:#146c2e !important;-webkit-text-fill-color:#fff;border-color:#146c2e}
.ch-panel .ch-btn-danger,.ch-ui .ch-btn-danger{color:#fff !important;background-color:#9b1c1c !important;-webkit-text-fill-color:#fff;border-color:#9b1c1c}
`.replace(/\s*\n\s*/g, '');

export const CH_TOKENS_CSS =
  `:root, .ch-ui {
  --ch-bg: #171a1f;
  --ch-surface: #1e232b;
  --ch-text: #e8eaed;
  --ch-muted: #9aa0a6;
  --ch-line: #2a3038;
  --ch-primary: #3d8bff;
  --ch-success: #1a7f37;
  --ch-danger: #a00;
  --ch-focus: #8ab4f8;
  --ch-warn: #e6c07b;
  --ch-radius: 10px;
  --ch-space: 8px;
  --ch-font: system-ui, "Segoe UI", sans-serif;
  --ch-shadow: 0 12px 40px rgba(0, 0, 0, 0.55);
}
.ch-ui :focus-visible {
  outline: 2px solid var(--ch-focus);
  outline-offset: 2px;
}
.ch-btn:focus-visible,.ch-panel button:focus-visible,.ch-panel input:focus-visible,.ch-panel select:focus-visible{
  outline:2px solid var(--ch-focus,#8ab4f8);outline-offset:2px
}` + CH_PANEL_SHELL_CSS;

/** Minified inject string for bookmark IIFEs (same rules as CH_TOKENS_CSS). */
export const CH_TOKENS_INJECT =
  ':root,.ch-ui{--ch-bg:#171a1f;--ch-surface:#1e232b;--ch-text:#e8eaed;--ch-muted:#9aa0a6;--ch-line:#2a3038;--ch-primary:#3d8bff;--ch-success:#1a7f37;--ch-danger:#a00;--ch-focus:#8ab4f8;--ch-warn:#e6c07b;--ch-radius:10px;--ch-space:8px;--ch-font:system-ui,"Segoe UI",sans-serif;--ch-shadow:0 8px 28px rgba(0,0,0,.45)}' +
  CH_PANEL_SHELL_CSS;

/** Inline starter panel box (when not using .ch-panel class). */
export const CH_STARTER_PANEL_STYLE =
  'position:fixed;right:16px;top:16px;pointer-events:auto;background:var(--ch-bg,#171a1f);color:var(--ch-text,#e8eaed);' +
  'border:1px solid var(--ch-line,#2a3038);border-radius:10px;padding:12px;box-shadow:0 8px 28px rgba(0,0,0,.45);' +
  'display:flex;flex-direction:column;gap:8px;min-width:280px;max-width:340px;overflow:hidden;box-sizing:border-box';

const STYLE_ID = 'ch-tokens';

/** Inject --ch-* + panel shell once into the host page (bookmark tools on foreign sites). */
export function ensureChTokens(doc: Document = document): HTMLStyleElement | null {
  if (typeof doc === 'undefined' || !doc?.documentElement) return null;
  const existing = doc.getElementById(STYLE_ID);
  if (existing) {
    // Upgrade older injects that only had color tokens
    if (
      existing.textContent &&
      (!existing.textContent.includes('.ch-panel-title') ||
        !existing.textContent.includes('.ch-btn') ||
        !existing.textContent.includes('color-scheme:dark'))
    ) {
      existing.textContent = CH_TOKENS_CSS;
    }
    return existing as HTMLStyleElement;
  }
  const style = doc.createElement('style');
  style.id = STYLE_ID;
  style.textContent = CH_TOKENS_CSS;
  (doc.head || doc.documentElement).appendChild(style);
  return style;
}
