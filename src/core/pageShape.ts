/** One line for the extension panel: what the open tab looks like, before any tool window. */

export type PageShapeCounts = {
  tables: number;
  cards: number;
  articles: number;
};

/** Menu / sidebar. A table there is the site chrome, not the page grid. */
const CHROME_SELECTOR = 'nav, aside, [role="navigation"]';

/**
 * A shelf card, not a wrapper named "cards" and not a word like "discard".
 * Kept as text so the extension copy can be checked against the same pattern.
 */
export const SHELF_CARD_CLASS = '(?:^|[\\s_-])(?:card|tile|product)(?:$|[\\s_-])';

const shelfCardClass = new RegExp(SHELF_CARD_CLASS, 'i');

function classNameOf(el: Element): string {
  return typeof el.className === 'string' ? el.className : '';
}

function inPageChrome(el: Element): boolean {
  return !!el.closest(CHROME_SELECTOR);
}

function looksLikeShelfCard(el: Element): boolean {
  return shelfCardClass.test(classNameOf(el));
}

function insideShelfCard(el: Element): boolean {
  let cur = el.parentElement;
  while (cur) {
    if (looksLikeShelfCard(cur)) return true;
    cur = cur.parentElement;
  }
  return false;
}

/**
 * What the open tab looks like, before any tool window.
 * A menu table and a one-row layout table do not count.
 * Nested "card-body" inside a card counts once.
 */
export function countPageShape(root: ParentNode = document): PageShapeCounts {
  let tables = 0;
  root.querySelectorAll('table').forEach((node) => {
    if (!(node instanceof Element) || inPageChrome(node)) return;
    if (node.querySelectorAll('tr').length >= 2) tables += 1;
  });
  let cards = 0;
  root.querySelectorAll('[class*="card" i], [class*="tile" i], [class*="product" i]').forEach((node) => {
    if (!(node instanceof Element) || !looksLikeShelfCard(node)) return;
    if (inPageChrome(node) || insideShelfCard(node)) return;
    cards += 1;
  });
  let articles = 0;
  root.querySelectorAll('article').forEach((node) => {
    if (!(node instanceof Element) || inPageChrome(node)) return;
    articles += 1;
  });
  return { tables, cards, articles };
}

export function shelfSentence(counts: Partial<PageShapeCounts> | null | undefined): string {
  const tables = Math.max(0, Number(counts?.tables) || 0);
  const cards = Math.max(0, Number(counts?.cards) || 0);
  const articles = Math.max(0, Number(counts?.articles) || 0);
  if (tables > 0 && (cards >= 3 || articles > 0)) {
    return 'На вкладке и таблица, и текст. Открой «Excel, Word или PDF» — подсказка выберет.';
  }
  if (tables > 0) return 'На вкладке есть таблица. Можно открыть Excel.';
  if (cards >= 3) return 'Похоже на витрину. «Обойти витрину» прокрутит ленту, эту панель можно закрыть.';
  if (articles > 0) return 'Похоже на статью. Word, PDF или Markdown.';
  return '';
}
