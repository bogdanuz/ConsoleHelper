/**
 * §8.7: print / «версия для печати» must not replace what the person sees on screen.
 * We capture the screen view only — never switch to print media.
 */

const PRINT_ONLY_NAMES =
  /(^|[\s_-])(print-only|only-print|for-print|print-version|version-print|printable|print-area|print-content|print-view|view-print|media-print)([\s_-]|$)/i;

const PRINT_LABEL =
  /версия\s+для\s+печати|version\s+for\s+print|printable\s+version|print\s+version|для\s+печати/i;

/** True when this element itself is a print-only / printable-version block. */
export function isPrintOnlyRoot(el: Element): boolean {
  const tag = el.tagName.toLowerCase();
  if (tag === 'link' && /print/i.test(el.getAttribute('media') || '')) return true;
  const names = `${typeof el.className === 'string' ? el.className : ''} ${el.id || ''}`;
  if (names.trim() && PRINT_ONLY_NAMES.test(names)) return true;
  const label = `${el.getAttribute('aria-label') || ''} ${el.getAttribute('title') || ''}`;
  if (PRINT_LABEL.test(label)) return true;
  // Hidden-on-screen blocks that sites keep for print (off-canvas duplicate tables).
  if (typeof el.className === 'string' && /\bprint\b/i.test(el.className)) {
    const view = el.ownerDocument?.defaultView;
    if (view) {
      try {
        const style = view.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') return true;
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && (rect.right < 0 || rect.bottom < 0 || rect.left > view.innerWidth + 50)) {
          return true;
        }
      } catch {
        /* jsdom */
      }
    }
  }
  return false;
}

/** True when the node sits inside a print-only block. */
export function isInsidePrintOnly(el: Element | null): boolean {
  let cur: Element | null = el;
  let guard = 0;
  while (cur && guard++ < 20) {
    if (isPrintOnlyRoot(cur)) return true;
    cur = cur.parentElement;
  }
  return false;
}

/** Skip this capture candidate — print-only chrome, not the on-screen table. */
export function shouldSkipPrintCapture(el: Element): boolean {
  return isInsidePrintOnly(el);
}
