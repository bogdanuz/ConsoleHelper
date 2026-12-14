/**
 * Mixed page (§8.7): left menu / sidebar must not win as the product grid.
 * Neutral heuristics only — no site names.
 */

const NAV_TAGS = new Set(['nav', 'aside']);

const NAV_ROLES =
  /^(navigation|complementary|menubar|menu|tree|tablist|directory)$/i;

const NAV_NAMES =
  /(^|[\s_-])(sidebar|side-bar|sidenav|side-nav|side-menu|left-menu|left-nav|main-nav|site-nav|nav-menu|menu-list|category-nav|categories|breadcrumb|breadcrumbs)([\s_-]|$)/i;

/** True when this element itself looks like page navigation chrome. */
export function isNavChromeRoot(el: Element): boolean {
  const tag = el.tagName.toLowerCase();
  if (NAV_TAGS.has(tag)) return true;
  const role = el.getAttribute('role') || '';
  if (NAV_ROLES.test(role)) return true;
  const names = `${typeof el.className === 'string' ? el.className : ''} ${el.id || ''}`;
  return !!names.trim() && NAV_NAMES.test(names);
}

/** True when the node sits inside nav / aside / sidebar chrome. */
export function isInsidePageNavChrome(el: Element | null): boolean {
  let cur: Element | null = el;
  let guard = 0;
  while (cur && guard++ < 20) {
    if (isNavChromeRoot(cur)) return true;
    cur = cur.parentElement;
  }
  return false;
}

/**
 * Narrow left column of mostly links — typical category menu without nav tag.
 * Uses layout boxes; safe in jsdom when geometry is stubbed to 0 (returns false).
 */
export function looksLikeSideMenuList(el: Element): boolean {
  const view = el.ownerDocument?.defaultView;
  const rect = el.getBoundingClientRect();
  if (rect.width < 40 || rect.width > 340) return false;
  const vw = view?.innerWidth || 0;
  if (vw > 0 && rect.left > vw * 0.42) return false;
  const links = el.querySelectorAll('a');
  if (links.length < 4) return false;
  const items = el.querySelectorAll('li, [role="listitem"]');
  if (items.length >= 4 && links.length >= Math.ceil(items.length * 0.55)) return true;
  if (links.length >= 6 && !el.querySelector('table, [role="grid"], [role="table"]')) {
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    // Menus are short labels; product shelves usually carry prices / long titles.
    if (/₽|€|\$|\d[\d\s]{2,}/.test(text) && text.length > 120) return false;
    return true;
  }
  return false;
}

/** Skip this capture candidate: inside nav chrome or is a left link menu. */
export function shouldSkipNavCapture(el: Element): boolean {
  if (isInsidePageNavChrome(el)) return true;
  if (looksLikeSideMenuList(el)) return true;
  return false;
}
