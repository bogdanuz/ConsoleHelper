export type ToolMeta = {
  id: string;
  name: string;
  file: string;
  tag: string;
  desc: string;
  /** What it does — for catalog cards */
  what: string;
  /** When to use it */
  when: string;
};

export function filterTools(tools: ToolMeta[], query: string): ToolMeta[] {
  const q = query.trim().toLowerCase();
  if (!q) return tools;
  return tools.filter((t) =>
    `${t.name} ${t.tag} ${t.desc} ${t.what} ${t.when} ${t.id}`.toLowerCase().includes(q),
  );
}

/** Menu section title from tool tag (bookmark + hub). */
export function menuGroupLabel(tag: string): string {
  const value = String(tag || '').toLowerCase();
  if (value === 'таблицы') return 'Таблицы';
  if (value === 'текст') return 'Текст';
  if (value === 'файл') return 'Файлы';
  return 'Прочее';
}

const MENU_GROUP_ORDER = ['Таблицы', 'Файлы', 'Прочее'];

/** Keep catalog order inside each group. */
export function groupToolsForMenu(tools: ToolMeta[]): { label: string; tools: ToolMeta[] }[] {
  const buckets = new Map<string, ToolMeta[]>();
  for (const tool of tools) {
    const label = menuGroupLabel(tool.tag);
    const list = buckets.get(label) || [];
    list.push(tool);
    buckets.set(label, list);
  }
  return MENU_GROUP_ORDER.filter((label) => buckets.has(label)).map((label) => ({
    label,
    tools: buckets.get(label)!,
  }));
}

/** Body of the bookmarklet / console one-liner (without `javascript:` prefix). */
export function loaderSnippet(baseUrl: string, file: string): string {
  const url = new URL(file, baseUrl).href;
  const toolsBase = new URL('tools/', baseUrl).href;
  return (
    `void(function(){` +
    `window.__CH_BASE__='${toolsBase}';` +
    `fetch('${url}?'+Date.now()).then(function(r){` +
    `if(!r.ok)throw new Error('HTTP '+r.status);` +
    `return r.text();` +
    `}).then(function(c){(0,eval)(c);}).catch(function(e){alert('Не загрузилось: '+e.message);});` +
    `})();`
  );
}

/** Catalog shown on the hub (launcher itself is not listed) */
export const CATALOG_TOOLS: ToolMeta[] = [
  {
    id: 'text-to-table',
    name: 'Таблица с экрана',
    file: 'tools/text-to-table.js',
    tag: 'таблицы',
    desc: 'Собрать Excel из текста на странице',
    what: 'Берёт сетку со страницы в редактор таблицы. Скачать можно Excel, Word, PDF, Markdown, CSV или HTML.',
    when: 'Таблица кривая, «нарисована» текстом или витрина разъехалась.',
  },
  {
    id: 'dom-tables',
    name: 'Готовые таблицы',
    file: 'tools/dom-tables.js',
    tag: 'таблицы',
    desc: 'Найти обычные таблицы на сайте',
    what: 'Подсвечивает готовые таблицы на странице. Кнопка «Открыть» на рамке открывает редактор: правки и Excel. (раньше: Найти таблицы)',
    when: 'На сайте уже есть нормальная таблица целиком.',
  },
  {
    id: 'screenshot',
    name: 'Снимок экрана',
    file: 'tools/screenshot.js',
    tag: 'файл',
    desc: 'Картинка страницы или области',
    what: 'Картинка всей страницы. В закладке скачивается сразу, без лишнего окна.',
    when: 'Скриншот всей страницы одним нажатием.',
  },
];
