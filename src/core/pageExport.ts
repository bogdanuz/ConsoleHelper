/** One screen for Excel / Word / PDF (D24). Names the page, does not build the file. */

export type PageExportKind = 'table' | 'article' | 'both' | 'unknown';

export type PageExportGuess = {
  kind: PageExportKind;
  hint: string;
  /** Which action to draw as the main button. */
  primary: 'excel' | 'word';
};

function hasDataTable(root: ParentNode): boolean {
  const tables = root.querySelectorAll('table');
  for (const table of tables) {
    if (table.closest('nav, aside, [role="navigation"]')) continue;
    if (table.querySelectorAll('tr').length >= 2) return true;
  }
  return false;
}

function hasReadableArticle(root: ParentNode): boolean {
  const scoped = root.querySelectorAll('article p, main p, .post p');
  const paragraphs = scoped.length >= 4 ? scoped : root.querySelectorAll('p');
  if (paragraphs.length < 4) return false;
  const text = [...paragraphs]
    .slice(0, 8)
    .map((p) => (p.textContent || '').replace(/\s+/g, ' ').trim())
    .join(' ');
  return text.length >= 180;
}

/** Guess whether the open page wants a spreadsheet or a document. */
export function guessPageExport(root: ParentNode = document): PageExportGuess {
  const table = hasDataTable(root);
  const article = hasReadableArticle(root);
  if (table && article) {
    return {
      kind: 'both',
      primary: 'excel',
      hint: 'На странице и таблица, и текст. Excel — для сетки. Word, PDF или Markdown — для статьи.',
    };
  }
  if (table) {
    return {
      kind: 'table',
      primary: 'excel',
      hint: 'Похоже на таблицу. Excel соберёт сетку. Word, PDF или Markdown — если нужен текст вокруг.',
    };
  }
  if (article) {
    return {
      kind: 'article',
      primary: 'word',
      hint: 'Похоже на статью. Word, PDF или Markdown. Excel — если внутри всё же сетка.',
    };
  }
  return {
    kind: 'unknown',
    primary: 'excel',
    hint: 'Не ясно, таблица это или текст. Выбери Excel, Word, PDF или Markdown.',
  };
}
