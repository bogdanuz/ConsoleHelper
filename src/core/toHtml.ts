import type { DocBlock, DocRun, DocTableCell } from './textDoc';

/** Escape text for HTML attribute / body. */
export function escapeHtmlText(text: string): string {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** One inline run → HTML (links, bold, italic). */
export function runsToHtml(runs: DocRun[], opts?: { hideLinks?: boolean }): string {
  const hideLinks = !!opts?.hideLinks;
  return (runs || [])
    .map((run) => {
      if (run.text === '\n') return '<br>';
      let html = escapeHtmlText(run.text || '').replace(/\n/g, '<br>');
      if (!html) return '';
      if (run.bold) html = `<strong>${html}</strong>`;
      if (run.italic) html = `<em>${html}</em>`;
      if (run.href && !hideLinks) {
        html = `<a href="${escapeHtmlText(run.href)}">${html}</a>`;
      }
      return html;
    })
    .join('');
}

function cellRuns(cell: DocTableCell | string): DocRun[] {
  if (typeof cell === 'string') return [{ text: cell }];
  return cell?.runs || [];
}

/**
 * Grid → clean HTML table fragment (first row = header).
 * Not Excel/MSO markup — for paste into notes / CMS.
 */
export function tableToHtml(
  rows: Array<Array<string | DocTableCell>>,
  opts?: { hideLinks?: boolean },
): string {
  const list = (rows || []).filter((row) => Array.isArray(row));
  if (!list.length) return '';
  const hideLinks = !!opts?.hideLinks;
  const width = Math.max(...list.map((row) => row.length), 1);
  const pad = (row: Array<string | DocTableCell>) => {
    const out = [...row];
    while (out.length < width) out.push(typeof row[0] === 'string' ? '' : { runs: [] });
    return out;
  };
  const header = pad(list[0]);
  const body = list.slice(1).map(pad);
  const headHtml = header
    .map((cell) => `<th>${runsToHtml(cellRuns(cell), { hideLinks })}</th>`)
    .join('');
  const bodyHtml = body
    .map((row) => {
      const cells = row
        .map((cell) => `<td>${runsToHtml(cellRuns(cell), { hideLinks })}</td>`)
        .join('');
      return `<tr>${cells}</tr>`;
    })
    .join('');
  return (
    '<table>\n' +
    `<thead><tr>${headHtml}</tr></thead>\n` +
    (bodyHtml ? `<tbody>${bodyHtml}</tbody>\n` : '') +
    '</table>'
  );
}

export type BlocksToHtmlOpts = {
  title?: string;
  toc?: boolean;
  hideLinks?: boolean;
  includeImages?: boolean;
  /** Wrap in a minimal HTML document (default true for download). */
  document?: boolean;
};

/**
 * Article blocks → clean HTML (semantic tags, light document shell).
 */
export function blocksToHtml(blocks: DocBlock[], opts: BlocksToHtmlOpts = {}): string {
  const hideLinks = !!opts.hideLinks;
  const includeImages = opts.includeImages !== false;
  const asDoc = opts.document !== false;
  const parts: string[] = [];

  if (opts.toc) {
    const headings = (blocks || []).filter(
      (block) => block.type === 'h1' || block.type === 'h2' || block.type === 'h3',
    );
    if (headings.length >= 2) {
      parts.push('<nav aria-label="Оглавление">');
      parts.push('<p><strong>Оглавление</strong></p>');
      parts.push('<ul>');
      headings.forEach((block) => {
        const label = runsToHtml(block.runs || [], { hideLinks: true }) || '…';
        parts.push(`<li>${label}</li>`);
      });
      parts.push('</ul>');
      parts.push('</nav>');
    }
  }

  let listOpen: 'ul' | 'ol' | null = null;
  const closeList = () => {
    if (listOpen) {
      parts.push(`</${listOpen}>`);
      listOpen = null;
    }
  };

  (blocks || []).forEach((block) => {
    if (!block) return;
    if (block.type !== 'li') closeList();

    if (block.type === 'img') {
      if (!includeImages || !block.src) return;
      const alt = escapeHtmlText(block.alt || 'картинка');
      parts.push(`<p><img src="${escapeHtmlText(block.src)}" alt="${alt}"></p>`);
      return;
    }
    if (block.type === 'table' && block.rows?.length) {
      parts.push(tableToHtml(block.rows, { hideLinks }));
      return;
    }

    const inner = runsToHtml(block.runs || [], { hideLinks });
    if (!inner && block.type !== 'pre' && block.type !== 'li') return;

    if (block.type === 'h1') parts.push(`<h1>${inner}</h1>`);
    else if (block.type === 'h2') parts.push(`<h2>${inner}</h2>`);
    else if (block.type === 'h3') parts.push(`<h3>${inner}</h3>`);
    else if (block.type === 'quote') parts.push(`<blockquote>${inner}</blockquote>`);
    else if (block.type === 'pre') {
      const raw = (block.runs || []).map((run) => run.text || '').join('');
      parts.push(`<pre>${escapeHtmlText(raw)}</pre>`);
    } else if (block.type === 'li') {
      const want: 'ul' | 'ol' = block.ordered ? 'ol' : 'ul';
      if (listOpen !== want) {
        closeList();
        parts.push(`<${want}>`);
        listOpen = want;
      }
      parts.push(`<li>${inner}</li>`);
    } else {
      parts.push(`<p>${inner}</p>`);
    }
  });
  closeList();

  const body = parts.join('\n');
  if (!asDoc) return body + (body ? '\n' : '');

  const title = escapeHtmlText(opts.title || 'Документ');
  return (
    '<!DOCTYPE html>\n' +
    `<html lang="ru">\n<head>\n<meta charset="utf-8">\n<title>${title}</title>\n` +
    '<style>body{font:16px/1.5 system-ui,sans-serif;max-width:42em;margin:1.5em auto;padding:0 1em;color:#111}' +
    'table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:6px 10px;text-align:left}' +
    'th{background:#f3f3f3}img{max-width:100%;height:auto}blockquote{margin-left:1em;color:#444}' +
    'pre{white-space:pre-wrap;font:13px Consolas,monospace}</style>\n' +
    '</head>\n<body>\n' +
    (opts.title ? `<h1>${title}</h1>\n` : '') +
    body +
    (body ? '\n' : '') +
    '</body>\n</html>\n'
  );
}
