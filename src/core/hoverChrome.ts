/**
 * Skip hover/shadow chrome that sites inject into the DOM (§8.7).
 * Literal: «тень строки при наведении попала в данные».
 */

const HOVER_CLASS =
  /(^|[\s_-])(hover|hovered|is-hover|is-hovered|row-hover|has-hover|mouseover|shadow)([\s_-]|$)/i;

/** True when the element looks like hover-only chrome (shadow / hover class, no real text). */
export function isHoverChromeElement(el: Element): boolean {
  if (el.getAttribute('aria-hidden') === 'true') return true;
  const cls = typeof el.className === 'string' ? el.className : el.getAttribute('class') || '';
  if (!HOVER_CLASS.test(cls)) return false;
  const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
  if (!text) return true;
  const meaningful = text.replace(/[·•|›‹«»…]/g, '').trim();
  return !meaningful;
}

/** True when this node or an ancestor is empty hover/shadow chrome. */
export function isInsideHoverChrome(el: Element | null): boolean {
  let cur: Element | null = el;
  let guard = 0;
  while (cur && guard++ < 12) {
    if (isHoverChromeElement(cur)) return true;
    cur = cur.parentElement;
  }
  return false;
}
