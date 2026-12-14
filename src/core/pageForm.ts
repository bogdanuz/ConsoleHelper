/**
 * §7.8 — каталог форм страниц (нейтральные названия).
 * От вёрстки сайта → к логике сборки: что считать строкой, что мусор.
 */
import { looksLikeCardShelf } from './cardShelf';
import { colsN } from './buildGrid';
import { findMetricStrip } from './metricStrip';
import { looksLikeTitle, parseRuNumber } from './parseRuNumber';
import { detectSpaListChrome } from './spaSettle';

/** Stable ids — never site or employer names. */
export type PageFormId =
  | 'html-table'
  | 'div-table'
  | 'card-shelf'
  | 'metric-strip'
  | 'catalog'
  | 'topic-list'
  | 'row-detail'
  | 'article'
  | 'gallery'
  | 'painted-table'
  | 'mixed'
  | 'one-cell-many-cols'
  | 'unknown';

export type PageFormEntry = {
  id: PageFormId;
  /** Short Russian label for status / docs. */
  label: string;
  /** What one Excel row should mean. */
  rowUnit: string;
  /** Typical junk to drop (neutral wording). */
  typicalJunk: string;
  /** One sentence for the tool status line when this form is guessed. */
  hint: string;
};

/** Catalog of page shapes — product source of truth for §7.8. */
export const PAGE_FORM_CATALOG: readonly PageFormEntry[] = [
  {
    id: 'html-table',
    label: 'Классическая HTML-таблица',
    rowUnit: 'Одна строка таблицы сайта → одна строка Excel',
    typicalJunk: 'Пустые строки шапки/подвала таблицы, кнопки в ячейках',
    hint: '',
  },
  {
    id: 'div-table',
    label: 'Таблица из блоков (div / CSS Grid / Flex)',
    rowUnit: 'Один визуальный ряд блоков → одна строка',
    typicalJunk: 'Рекламные вставки между рядами, пустые ячейки-заглушки',
    hint: 'Похоже на таблицу из блоков — собрали как настоящие столбцы',
  },
  {
    id: 'card-shelf',
    label: 'Сетка карточек',
    rowUnit: 'Одна карточка товара/позиции → одна строка',
    typicalJunk: 'Меню, баннеры, «похожие», пустые слоты сетки',
    hint: 'Похоже на сетку товаров — умная вёрстка соберёт по строкам',
  },
  {
    id: 'metric-strip',
    label: 'Полоса показателей (KPI)',
    rowUnit: 'Один блок: название + крупная сумма + пары подпись/число → одна строка',
    typicalJunk: 'Соседние виджеты, кнопки «обновить», пустые карточки',
    hint: 'Похоже на карточки показателей — одна карточка = одна строка Excel',
  },
  {
    id: 'catalog',
    label: 'Каталог (название + цена)',
    rowUnit: 'Одна позиция каталога → одна строка',
    typicalJunk: 'Фильтры, сортировка, пагинация, реклама в ленте',
    hint: 'Похоже на каталог — проверьте шапку Название / Цена',
  },
  {
    id: 'topic-list',
    label: 'Список тем / форум',
    rowUnit: 'Одна тема → одна строка',
    typicalJunk: 'Боковое меню, статистика раздела, кнопки «новая тема»',
    hint: 'Похоже на список тем — одна тема должна стать одной строкой',
  },
  {
    id: 'row-detail',
    label: 'Ряд + детали',
    rowUnit: 'Заголовок ряда + поля деталей в одной строке Excel',
    typicalJunk: 'Хвост навигации, дубли заголовка страницы',
    hint: 'Похоже на ряд с деталями — склеим в одну строку',
  },
  {
    id: 'article',
    label: 'Статья / длинный текст',
    rowUnit: 'Не таблица — путь «Текст → документ»',
    typicalJunk: 'Меню, cookie, «поделиться», боковые блоки',
    hint: 'Похоже на статью — для таблицы данных лучше другой участок',
  },
  {
    id: 'gallery',
    label: 'Галерея',
    rowUnit: 'Одна картинка / подпись → одна строка',
    typicalJunk: 'Лайтбокс-кнопки, счётчики слайдов',
    hint: 'Похоже на галерею — строки по картинкам или подписям',
  },
  {
    id: 'painted-table',
    label: 'Таблица картинкой',
    rowUnit: 'Не HTML-таблица — снимок экрана или обвести область',
    typicalJunk: 'Подписи поверх холста, кнопки зума, легенда графика',
    hint: 'Похоже, таблица нарисована картинкой — лучше снимок экрана или обвести область',
  },
  {
    id: 'mixed',
    label: 'Смешанная страница',
    rowUnit: 'Нужна область съёма — иначе смешаются меню и данные',
    typicalJunk: 'Навигация, футер, виджеты рядом с таблицей',
    hint: 'На странице несколько блоков — лучше обвести нужную область',
  },
  {
    id: 'one-cell-many-cols',
    label: 'В коде мало колонок, на экране много',
    rowUnit: 'Как на экране: визуальные колонки, не «весь текст ячейки»',
    typicalJunk: 'Скрытый текст, иконки без смысла, дубли screen-reader',
    hint: 'В коде мало колонок, на экране больше — собрали по расположению',
  },
  {
    id: 'unknown',
    label: 'Неясная форма',
    rowUnit: 'Сетка как получилась; человек может поправить в редакторе',
    typicalJunk: 'Всё лишнее вокруг данных',
    hint: '',
  },
] as const;

const byId = new Map(PAGE_FORM_CATALOG.map((e) => [e.id, e]));

export function getPageForm(id: PageFormId): PageFormEntry {
  return byId.get(id) || byId.get('unknown')!;
}

export function pageFormHint(id: PageFormId): string {
  return getPageForm(id).hint;
}

function looksLikeForumStat(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  if (/^\d+[\s\u00a0]*(ответ|сообщ|коммент|сид|пир|скачиван)/i.test(t)) return true;
  if (/^\d+([.,]\d+)?\s*(б|байт|kb|mb|gb|tb|кб|мб|гб|тб)\.?$/i.test(t)) return true;
  if (/^(вчера|сегодня|завтра)$/i.test(t)) return true;
  if (/^\d{1,2}[./]\d{1,2}([./]\d{2,4})?$/.test(t)) return true;
  return false;
}

function catalogHits(rows: string[][]): number {
  let hits = 0;
  for (const row of rows.slice(0, 10)) {
    const first = String(row[0] ?? '').trim();
    if (!looksLikeTitle(first) || (first.length < 12 && !/\s/.test(first))) continue;
    const rest = row.slice(1).some((c) => {
      const t = String(c ?? '').trim();
      return parseRuNumber(t) !== null || /^\d+[\s\u00a0]*отзыв/i.test(t);
    });
    if (rest) hits++;
  }
  return hits;
}

function topicListHits(rows: string[][]): number {
  let hits = 0;
  for (let i = 0; i < Math.min(rows.length, 12); i++) {
    const row = rows[i]!;
    const first = String(row[0] ?? '').trim();
    if (!looksLikeTitle(first) || first.length < 8) continue;
    const same = row.slice(1).some((c) => looksLikeForumStat(String(c ?? '')));
    const next = rows[i + 1];
    const below =
      next &&
      next.map((c) => String(c ?? '').trim()).filter(Boolean).every((c) => looksLikeForumStat(c) || parseRuNumber(c) !== null) &&
      next.some((c) => String(c ?? '').trim());
    if (same || below) hits++;
  }
  return hits;
}

/**
 * Guess page form from an already-captured grid (not live DOM).
 * Same signals as legacy detectGridForm, but returns catalog ids.
 */
export function detectPageFormFromGrid(rows: string[][]): PageFormId {
  if (!rows.length) return 'unknown';

  if (looksLikeCardShelf(rows)) return 'card-shelf';

  // KPI strip: short title + sum + at least one label/value detail (not bare name+price).
  {
    let kpi = 0;
    for (const row of rows.slice(0, 8)) {
      const t = String(row[0] ?? '').trim();
      const n = String(row[1] ?? '').trim();
      const label = String(row[2] ?? '').trim();
      const val = String(row[3] ?? '').trim();
      if (!looksLikeTitle(t) || t.length > 32 || parseRuNumber(n) === null) continue;
      if (row.length < 4 || !label || label.length > 24) continue;
      if (parseRuNumber(val) === null && !/%$/.test(val)) continue;
      kpi++;
    }
    if (kpi >= 2 && kpi >= Math.ceil(Math.min(rows.length, 8) * 0.5)) return 'metric-strip';
  }

  const topics = topicListHits(rows);
  const catalogs = catalogHits(rows);
  if (topics >= 3 && topics >= catalogs) return 'topic-list';
  if (catalogs >= 2) return 'catalog';

  const cols = colsN(rows);
  const first = String(rows[0]?.[0] ?? '').trim();
  if (
    cols >= 2 &&
    rows.length >= 2 &&
    /^(название|наименование|тема|name|title|товар)/i.test(first)
  ) {
    return 'html-table';
  }

  // Row + detail: title row then short metric row under it, often 1–2 cols.
  if (rows.length >= 4 && cols <= 3) {
    let pairs = 0;
    for (let i = 0; i + 1 < Math.min(rows.length, 12); i += 1) {
      const a = String(rows[i]?.[0] ?? '').trim();
      const b = rows[i + 1] || [];
      const bCells = b.map((c) => String(c ?? '').trim()).filter(Boolean);
      if (looksLikeTitle(a) && bCells.length && bCells.every((c) => looksLikeForumStat(c) || parseRuNumber(c) !== null)) {
        pairs++;
      }
    }
    if (pairs >= 2) return 'row-detail';
  }

  return 'unknown';
}

/** Map structural capture kind → catalog form. */
export function pageFormFromDomKind(kind: string, rows: string[][]): PageFormId {
  if (kind === 'gallery') return 'gallery';
  if (kind === 'visual-columns') return 'one-cell-many-cols';
  if (kind === 'html-table') {
    const fromGrid = detectPageFormFromGrid(rows);
    if (fromGrid === 'topic-list' || fromGrid === 'catalog') return fromGrid;
    return 'html-table';
  }
  if (kind === 'css-grid' || kind === 'flex-table' || kind === 'aria-grid') {
    const fromGrid = detectPageFormFromGrid(rows);
    if (fromGrid !== 'unknown') return fromGrid;
    return 'div-table';
  }
  if (kind === 'metric-strip') return 'metric-strip';
  if (kind === 'repeated-rows') {
    const fromGrid = detectPageFormFromGrid(rows);
    if (
      fromGrid === 'topic-list' ||
      fromGrid === 'catalog' ||
      fromGrid === 'card-shelf' ||
      fromGrid === 'metric-strip'
    ) {
      return fromGrid;
    }
    // Shelf of cards often comes through as repeated-rows.
    if (looksLikeCardShelf(rows) || (rows.length >= 3 && colsN(rows) >= 2 && colsN(rows) <= 6)) {
      const titles = rows.filter((r) => looksLikeTitle(String(r[0] ?? ''))).length;
      if (titles >= Math.min(3, rows.length)) return 'card-shelf';
    }
    return fromGrid === 'unknown' ? 'div-table' : fromGrid;
  }
  return detectPageFormFromGrid(rows);
}

const CHROME =
  /^(script|style|noscript|svg|template|button|input|select|textarea|iframe|canvas|video|audio)$/i;

/** Prefer these containers when the whole page is mixed (§7.8). */
const MAIN_SEL =
  'main, [role="main"], #content, #main, .content, .main-content, [class*="page-content" i]';

const LIST_ROW_SELECTORS =
  ':scope > .row, :scope > li.item, :scope > .topic-row, :scope > li.topic, :scope > [class*="topic-row" i], :scope > [class*="thread-row" i], :scope > ul > li, :scope > ol > li';

function collectRepeatedRowSiblings(root: Element): Element[] {
  const byClass = new Map<string, Element[]>();
  for (const child of root.children) {
    if (!(child instanceof Element) || CHROME.test(child.tagName)) continue;
    const cls = child.className;
    if (typeof cls !== 'string' || !cls.trim()) continue;
    const key = cls.trim().split(/\s+/).sort().join(' ');
    if (!/row|topic|thread|item|entry/i.test(key)) continue;
    const bucket = byClass.get(key) || [];
    bucket.push(child);
    byClass.set(key, bucket);
  }
  let best: Element[] = [];
  for (const group of byClass.values()) {
    if (group.length >= 3 && group.length > best.length) best = group;
  }
  return best;
}

function collectListRowElements(root: Element): Element[] {
  if (root.matches('.row, li.item, .topic-row, li.topic, [class*="topic-row" i]')) return [root];
  const direct = [...root.querySelectorAll(LIST_ROW_SELECTORS)];
  if (direct.length >= 3) return direct;
  for (const child of root.children) {
    if (!(child instanceof Element)) continue;
    if (child.tagName === 'UL' || child.tagName === 'OL') {
      const lis = [...child.children].filter((c) => c instanceof Element && c.tagName === 'LI') as Element[];
      if (lis.length >= 3) return lis;
    }
    const nested = [...child.querySelectorAll(LIST_ROW_SELECTORS)];
    if (nested.length >= 3) return nested;
  }
  const repeated = collectRepeatedRowSiblings(root);
  if (repeated.length >= 3) return repeated;
  return [];
}

function looksLikeTopicListRow(row: Element): boolean {
  const titleEl = row.querySelector(':scope .title, :scope [class*="title" i]:not([class*="subtitle" i]), :scope a');
  const titleText = (titleEl?.textContent || '').replace(/\s+/g, ' ').trim();
  if (!titleText || titleText.length < 8 || !looksLikeTitle(titleText)) return false;
  const statEls = row.querySelectorAll(':scope .stat, :scope [class*="meta" i], :scope time, :scope span');
  for (const el of statEls) {
    if (el === titleEl || titleEl?.contains(el)) continue;
    if (looksLikeForumStat(el.textContent || '')) return true;
  }
  const t = (row.textContent || '').replace(/\s+/g, ' ').trim();
  return /\d+[\s\u00a0]*(ответ|сообщ|коммент)/i.test(t) && /(вчера|сегодня|\d{1,2}[./]\d{1,2})/i.test(t);
}

function rowHasCatalogPriceSignal(text: string): boolean {
  const t = text.trim();
  if (!t) return false;
  if (/\d[\d\s\u00a0]*(?:₽|руб)/i.test(t)) return true;
  return /\d{1,3}[\s\u00a0]\d{3}/.test(t) || /\d{4,}/.test(t);
}

function rowLooksLikeCatalogItem(row: Element): boolean {
  const t = (row.textContent || '').replace(/\s+/g, ' ').trim();
  if (rowHasCatalogPriceSignal(t)) return true;
  const cells = [...row.children].filter((c) => c instanceof Element && !CHROME.test(c.tagName)) as Element[];
  if (cells.length < 2) return false;
  const left = (cells[0]!.textContent || '').replace(/\s+/g, ' ').trim();
  const right = (cells[1]!.textContent || '').replace(/\s+/g, ' ').trim();
  return looksLikeTitle(left) && left.length >= 8 && parseRuNumber(right) !== null;
}

function looksLikeRowDetailListRow(row: Element): boolean {
  const hasIdChild = !!row.querySelector(
    ':scope .id, :scope [class*="id" i]:not([class*="grid" i]), :scope [data-id]',
  );
  const t = (row.textContent || '').replace(/\s+/g, ' ').trim();
  if (t.length < 12 || !/[a-zA-Zа-яА-Я]/.test(t)) return false;
  const hasIdText = /\bID-\d+\b/i.test(t) || /\b[A-Z]{2}\d{2,}-\w+/i.test(t);
  if (!hasIdChild && !hasIdText) return false;
  const numMatches = t.match(/\d[\d\s\u00a0.,]{2,}/g);
  return (numMatches?.length ?? 0) >= 2;
}

export type DocumentFormScan = {
  /** Best single guess for the data block (not always the whole page). */
  primary: PageFormId;
  /** Distinct forms seen on the page (nav ignored). */
  forms: PageFormId[];
  /** True when ≥2 different data-like forms compete. */
  isMixed: boolean;
  /** Russian status hint; empty if nothing useful. */
  hint: string;
  /** SPA / lazy-list tip when chrome is detected (also folded into hint when relevant). */
  spaHint?: string;
  /** Suggested tool path for the human. */
  suggest: 'table' | 'region' | 'text-doc' | 'gallery';
};

const DATA_FORMS: ReadonlySet<string> = new Set([
  'html-table',
  'div-table',
  'card-shelf',
  'metric-strip',
  'catalog',
  'topic-list',
  'row-detail',
  'one-cell-many-cols',
  'gallery',
  'article',
  'painted-table',
]);

function isArticleLike(root: Element): boolean {
  if (root.querySelector('table, [role="grid"], [role="table"]')) return false;
  if (findMetricStrip(root)) return false;
  const cards = root.querySelectorAll('article, [class*="card" i], [class*="tile" i]');
  if (cards.length >= 3) return false;
  const paragraphs = root.querySelectorAll('p');
  const textLen = (root.textContent || '').replace(/\s+/g, ' ').trim().length;
  return paragraphs.length >= 5 && textLen >= 280;
}

function isPaintedTableLike(root: Element): boolean {
  if (root.querySelector('table, [role="grid"], [role="table"]')) return false;
  const canvases = root.querySelectorAll('canvas');
  if (canvases.length >= 4) return true;
  const svgCells = root.querySelectorAll('svg[class*="cell" i], svg[class*="grid" i], [class*="sheet" i] canvas');
  return svgCells.length >= 4;
}

function isGalleryLike(root: Element): boolean {
  const imgs = root.querySelectorAll('img');
  if (imgs.length < 4) return false;
  const textLen = (root.textContent || '').replace(/\s+/g, ' ').trim().length;
  // Captions are short; long body text → not a pure gallery.
  return textLen < Math.max(200, imgs.length * 40);
}

/**
 * Lightweight DOM peek: what shape is this root, before full grid capture.
 * Does not invent columns — only names the form for status / mode hints.
 */
export function detectPageFormFromDom(root: Element): PageFormId {
  const table: HTMLTableElement | null =
    root instanceof HTMLTableElement
      ? root
      : (root.querySelector('table.wikitable, table, .wikitable table') as HTMLTableElement | null);
  if (table) {
    const maxCells = Math.max(0, ...[...table.rows].map((r) => r.cells.length));
    if (maxCells <= 1) {
      const spans = table.querySelectorAll('td span, td div, th span').length;
      if (spans >= 6) return 'one-cell-many-cols';
    }
    return 'html-table';
  }

  const role = (root.getAttribute('role') || '').toLowerCase();
  if (role === 'grid' || role === 'table' || role === 'treegrid') return 'div-table';
  if (root.querySelector('[role="grid"], [role="table"], [role="treegrid"]')) return 'div-table';

  const style = (() => {
    try {
      return root.ownerDocument?.defaultView?.getComputedStyle(root);
    } catch {
      return null;
    }
  })();
  const display = style?.display || '';
  const inline = root.getAttribute('style') || '';
  if (display.includes('grid') || /display\s*:\s*grid/i.test(inline)) return 'div-table';
  if (!(root instanceof HTMLTableElement) && findMetricStrip(root)) return 'metric-strip';

  if (display.includes('flex') || /display\s*:\s*flex/i.test(inline)) {
    const kids = [...root.children].filter((c) => c instanceof Element && !CHROME.test(c.tagName));
    const flexRows = kids.filter((c) => {
      const s = c.getAttribute('style') || '';
      let d = '';
      try {
        d = c.ownerDocument?.defaultView?.getComputedStyle(c)?.display || '';
      } catch {
        /* jsdom */
      }
      return d.includes('flex') || /display\s*:\s*flex/i.test(s);
    });
    if (flexRows.length >= 2) return 'div-table';
  }

  const articles = root.querySelectorAll('article, [class*="card" i], [class*="tile" i]');
  if (articles.length >= 3) return 'card-shelf';

  if (isGalleryLike(root)) return 'gallery';
  if (isPaintedTableLike(root)) return 'painted-table';
  if (isArticleLike(root)) return 'article';

  const listRows = collectListRowElements(root);
  if (listRows.length >= 3) {
    let topics = 0;
    let detail = 0;
    let priced = 0;
    for (const row of listRows.slice(0, 12)) {
      if (looksLikeTopicListRow(row)) topics++;
      if (looksLikeRowDetailListRow(row)) detail++;
      if (rowLooksLikeCatalogItem(row)) priced++;
    }
    if (topics >= 2) return 'topic-list';
    if (detail >= 2) return 'row-detail';
    if (priced >= 2) return 'catalog';
  }

  if (root.matches(`${MAIN_SEL}, [id$="-page"], [id$="-main"]`)) {
    for (const child of root.children) {
      if (!(child instanceof Element) || CHROME.test(child.tagName)) continue;
      const nested = detectPageFormFromDom(child);
      if (nested !== 'unknown') return nested;
    }
  }

  return 'unknown';
}

/** Prefer main/content when scanning a whole mixed document. */
export function preferMainContent(doc: Document): Element {
  const main = doc.querySelector(MAIN_SEL);
  if (main instanceof Element) return main;
  return doc.body || doc.documentElement;
}

function collectDocumentForms(root: Element): PageFormId[] {
  const found = new Set<PageFormId>();

  root.querySelectorAll('table').forEach((table) => {
    if (table.closest('nav, aside, [role="navigation"]')) return;
    const form = detectPageFormFromDom(table);
    if (form !== 'unknown' && DATA_FORMS.has(form)) found.add(form);
  });

  root.querySelectorAll('[role="grid"], [role="table"]').forEach((el) => {
    if (el.closest('nav, aside, [role="navigation"]')) return;
    found.add('div-table');
  });

  const shelfHost = root.querySelectorAll('article, [class*="card" i], [class*="tile" i]');
  if (shelfHost.length >= 3) found.add('card-shelf');

  // Local gallery / article islands (not the whole page).
  root.querySelectorAll('section, main, div, article').forEach((el) => {
    if (el.closest('nav, aside, [role="navigation"]')) return;
    if (isGalleryLike(el) && el.querySelectorAll('img').length >= 4) found.add('gallery');
  });

  const articleRoots = root.querySelectorAll('article, .post, .entry, [class*="article" i]');
  for (const el of articleRoots) {
    if (isArticleLike(el)) {
      found.add('article');
      break;
    }
  }
  // Whole root as article only when no table/shelf already found.
  if (!found.has('html-table') && !found.has('card-shelf') && isArticleLike(root)) {
    found.add('article');
  }

  root.querySelectorAll('[id*="topic" i], [class*="topic-list" i], [class*="thread-list" i]').forEach((host) => {
    if (host.closest('nav, aside, [role="navigation"]')) return;
    if (detectPageFormFromDom(host) === 'topic-list') found.add('topic-list');
  });

  root.querySelectorAll('[class*="kpi" i], [class*="metric" i], [id*="kpi" i]').forEach((host) => {
    if (host.closest('nav, aside, [role="navigation"]')) return;
    if (detectPageFormFromDom(host) === 'metric-strip') found.add('metric-strip');
  });
  if (findMetricStrip(root)) found.add('metric-strip');
  if (isPaintedTableLike(root)) found.add('painted-table');

  root.querySelectorAll('ul, ol').forEach((list) => {
    if (list.closest('nav, aside, [role="navigation"]')) return;
    const form = detectPageFormFromDom(list);
    if (form !== 'unknown' && DATA_FORMS.has(form)) found.add(form);
  });

  root.querySelectorAll('div[style*="grid" i], section[style*="grid" i]').forEach((el) => {
    if (el.closest('nav, aside, [role="navigation"]')) return;
    if (detectPageFormFromDom(el) === 'div-table') found.add('div-table');
  });

  root.querySelectorAll('[class*="virtual" i], [class*="infinite" i], [id*="virtual" i]').forEach((host) => {
    if (host.closest('nav, aside, [role="navigation"]')) return;
    const form = detectPageFormFromDom(host);
    if (form !== 'unknown' && DATA_FORMS.has(form)) found.add(form);
  });

  return [...found];
}

const SPA_HINT_FORMS: ReadonlySet<PageFormId> = new Set([
  'catalog',
  'div-table',
  'card-shelf',
  'topic-list',
  'row-detail',
  'mixed',
]);

function attachSpaHint(hint: string, primary: PageFormId, isMixed: boolean, spaMessage: string | undefined): string {
  if (!spaMessage) return hint;
  if (hint.includes(spaMessage)) return hint;
  if (!SPA_HINT_FORMS.has(primary) && !isMixed) return hint;
  return hint ? `${hint} ${spaMessage}` : spaMessage;
}

function suggestFor(primary: PageFormId, isMixed: boolean): DocumentFormScan['suggest'] {
  if (isMixed) return 'region';
  if (primary === 'article') return 'text-doc';
  if (primary === 'gallery') return 'gallery';
  if (primary === 'painted-table') return 'region';
  return 'table';
}

/** Same visual table described twice — not a mixed page. */
export function collapseCompatibleForms(forms: readonly PageFormId[]): PageFormId[] {
  const set = new Set(forms);
  if (set.has('html-table') && set.has('catalog')) set.delete('catalog');
  if (set.has('div-table') && set.has('catalog')) set.delete('catalog');
  if (set.has('card-shelf') && set.has('catalog')) set.delete('catalog');
  if (set.has('html-table') && set.has('one-cell-many-cols')) set.delete('one-cell-many-cols');
  if (set.has('html-table') && set.has('div-table')) set.delete('div-table');
  if (set.has('html-table') && set.has('painted-table')) set.delete('painted-table');
  return [...set];
}

/** Status line when two real data shapes share the page. */
export function formatMixedHint(forms: readonly PageFormId[]): string {
  const labels = collapseCompatibleForms(forms)
    .filter((id) => id !== 'mixed' && id !== 'unknown')
    .map((id) => getPageForm(id).label)
    .filter(Boolean)
    .slice(0, 3);
  const listed = labels.length >= 2 ? ` (${labels.join('; ')})` : '';
  return `На странице несколько блоков${listed} — лучше обвести нужную область`;
}

/**
 * Scan a document (or a large root) for competing page forms.
 * Used when the person did not outline a region yet (§7.8 mixed pages).
 */
export function analyzeDocumentForms(root: Document | Element): DocumentFormScan {
  const el = root instanceof Document ? preferMainContent(root) : root;
  const scanRoot = root instanceof Document ? root.body || root.documentElement : root;
  const forms = collectDocumentForms(scanRoot);

  // Also peek the preferred main — may be cleaner than body.
  const mainForm = detectPageFormFromDom(el);
  if (mainForm !== 'unknown' && DATA_FORMS.has(mainForm) && !forms.includes(mainForm)) {
    forms.push(mainForm as PageFormId);
  }

  const dataOnly = forms.filter((f) => f !== 'unknown');
  const competing = collapseCompatibleForms(dataOnly);
  const isMixed = competing.length >= 2;

  let primary: PageFormId = 'unknown';
  if (isMixed) {
    primary = 'mixed';
  } else if (dataOnly.length === 1) {
    primary = dataOnly[0]!;
  } else if (mainForm !== 'unknown') {
    primary = mainForm;
  } else if (dataOnly.length) {
    // Prefer table-like over article when somehow not flagged mixed.
    const order = [
      'one-cell-many-cols',
      'html-table',
      'div-table',
      'card-shelf',
      'catalog',
      'topic-list',
      'gallery',
      'painted-table',
      'article',
    ] as const;
    primary = order.find((id) => dataOnly.includes(id)) || dataOnly[0]!;
  }

  const spaHit = detectSpaListChrome(scanRoot);
  const spaHint = spaHit?.message;

  let hint = isMixed
    ? formatMixedHint(dataOnly)
    : primary !== 'unknown'
      ? getPageForm(primary).hint
      : '';
  hint = attachSpaHint(hint, primary, isMixed, spaHint);

  return {
    primary,
    forms: dataOnly,
    isMixed,
    hint,
    spaHint: spaHint || undefined,
    suggest: suggestFor(primary, isMixed),
  };
}

/** Merge document-level hint into a capture status line. */
export function mergeFormHint(baseHint: string, scan: DocumentFormScan | null | undefined): string {
  let out = baseHint || '';
  if (scan?.hint) {
    if (!out) out = scan.hint;
    else if (!out.includes(scan.hint)) out = `${out}. ${scan.hint}`;
  }
  if (scan?.spaHint && !out.includes(scan.spaHint)) {
    out = out ? `${out} ${scan.spaHint}` : scan.spaHint;
  }
  return out;
}
