/**
 * Remember which vitrine tab / filter / sort was active when we captured (§8.7).
 * Neutral labels only — no site names.
 */

export type CaptureScopeKind = 'tab' | 'filter' | 'sort';

export type CaptureScope = {
  kind: CaptureScopeKind;
  /** Short human label from the page control. */
  label: string;
  /** One status/tip sentence in Russian. */
  message: string;
};

const OUR_UI = '[data-ch],[data-tp],[data-tx],[data-ch-textdoc],[data-ch-media]';

const SORT_HINT =
  /сортир|упорядоч|sort|order|filter|фильтр|показат|сначала|по цене|по дате|по рейтинг/i;

const cleanLabel = (raw: string): string => {
  const t = String(raw || '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^["«]+|["»]+$/g, '');
  if (t.length < 2 || t.length > 80) return '';
  if (/^(on|off|true|false|\d+)$/i.test(t)) return '';
  return t.length > 48 ? t.slice(0, 45).trimEnd() + '…' : t;
};

const scopeMessage = (kind: CaptureScopeKind, label: string): string => {
  if (kind === 'tab') return `Снято при вкладке «${label}»`;
  if (kind === 'sort') return `Снято при сортировке «${label}»`;
  return `Снято при фильтре «${label}»`;
};

const isOurs = (el: Element | null): boolean => !!(el && el.closest(OUR_UI));

const labelOf = (el: Element): string => {
  const aria = cleanLabel(el.getAttribute('aria-label') || '');
  if (aria) return aria;
  const title = cleanLabel(el.getAttribute('title') || '');
  if (title) return title;
  return cleanLabel(el.textContent || '');
};

/** Active ARIA tab near the list (or anywhere on the page). */
export function detectActiveTab(root: ParentNode = document): CaptureScope | null {
  const selected = [
    ...root.querySelectorAll('[role="tab"][aria-selected="true"]'),
    ...root.querySelectorAll('[role="tab"][aria-current="page"]'),
    ...root.querySelectorAll('[role="tab"][aria-current="true"]'),
  ];
  for (const tab of selected) {
    if (isOurs(tab)) continue;
    const label = labelOf(tab);
    if (!label) continue;
    return { kind: 'tab', label, message: scopeMessage('tab', label) };
  }
  return null;
}

/** Pressed filter chip / toggle. */
export function detectActiveFilter(root: ParentNode = document): CaptureScope | null {
  const pressed = [
    ...root.querySelectorAll('[aria-pressed="true"]'),
    ...root.querySelectorAll('[role="radio"][aria-checked="true"]'),
    ...root.querySelectorAll('[role="option"][aria-selected="true"]'),
  ];
  for (const el of pressed) {
    if (isOurs(el)) continue;
    if ((el.getAttribute('role') || '').toLowerCase() === 'tab') continue;
    const label = labelOf(el);
    if (!label) continue;
    const context =
      (el.closest('[role="toolbar"], [role="group"], [role="listbox"], nav, form')?.textContent || '') +
      ' ' +
      (el.getAttribute('name') || '') +
      ' ' +
      (el.id || '');
    if (!SORT_HINT.test(context) && !SORT_HINT.test(label)) {
      // Still accept pressed chips with a clear human label near a list.
      if (label.length < 4) continue;
    }
    const kind: CaptureScopeKind = SORT_HINT.test(label) && /сортир|сначала|по /i.test(label) ? 'sort' : 'filter';
    return { kind, label, message: scopeMessage(kind, label) };
  }
  return null;
}

/** Selected option in a sort/filter &lt;select&gt;. */
export function detectActiveSortSelect(root: ParentNode = document): CaptureScope | null {
  const selects = [...root.querySelectorAll('select')];
  for (const sel of selects) {
    if (isOurs(sel)) continue;
    const meta =
      (sel.getAttribute('aria-label') || '') +
      ' ' +
      (sel.getAttribute('name') || '') +
      ' ' +
      (sel.id || '') +
      ' ' +
      (sel.previousElementSibling?.textContent || '');
    if (!SORT_HINT.test(meta) && !SORT_HINT.test(sel.className || '')) continue;
    const opt = sel.selectedOptions?.[0] || sel.options?.[sel.selectedIndex];
    if (!opt) continue;
    const label = cleanLabel(opt.textContent || opt.label || '');
    if (!label) continue;
    // Skip empty «default» placeholders.
    if (/^(выберите|choose|select|все|all|—|-)$/i.test(label)) continue;
    return { kind: 'sort', label, message: scopeMessage('sort', label) };
  }
  return null;
}

/** Best single scope signal for the capture status line. */
export function detectCaptureScope(root: ParentNode = document): CaptureScope | null {
  return detectActiveTab(root) || detectActiveFilter(root) || detectActiveSortSelect(root);
}

/** When the page filter changed after capture — remind what is in the grid. */
export function captureScopeMismatch(
  captured: CaptureScope | null | undefined,
  current: CaptureScope | null | undefined,
): string {
  if (!captured?.label || !current?.label) return '';
  if (captured.label === current.label && captured.kind === current.kind) return '';
  return `В таблице — «${captured.label}», на сайте сейчас «${current.label}»`;
}
