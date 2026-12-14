import type { DocBlock, DocRun, DocTableCell } from './textDoc';

/** One inline run → plain text (optional URL in parentheses). */
export function runsToPlainText(runs: DocRun[], opts?: { hideLinks?: boolean }): string {
  const hideLinks = !!opts?.hideLinks;
  return (runs || [])
    .map((run) => {
      const text = String(run.text || '');
      if (!text) return '';
      if (run.href && !hideLinks) return `${text} (${run.href})`;
      return text;
    })
    .join('')
    .replace(/[ \t]+\n/g, '\n')
    .trim();
}

function cellPlain(cell: DocTableCell | string): string {
  if (typeof cell === 'string') return String(cell).replace(/\r\n|\r|\n/g, ' ').trim();
  return (cell?.runs || [])
    .map((run) => run.text || '')
    .join('')
    .replace(/\r\n|\r|\n/g, ' ')
    .trim();
}

/**
 * Grid → tab-separated plain text (opens in Notepad / Excel paste).
 * First row is the header when present.
 */
export function tableToPlainText(rows: Array<Array<string | DocTableCell>>): string {
  const list = (rows || []).filter((row) => Array.isArray(row));
  if (!list.length) return '';
  const width = Math.max(...list.map((row) => row.length), 1);
  return (
    list
      .map((row) => {
        const cells = row.map(cellPlain);
        while (cells.length < width) cells.push('');
        return cells.join('\t');
      })
      .join('\n') + '\n'
  );
}

export type BlocksToPlainTextOpts = {
  title?: string;
  toc?: boolean;
  hideLinks?: boolean;
  includeImages?: boolean;
};

/**
 * Article blocks → readable .txt (no Markdown markers).
 */
export function blocksToPlainText(blocks: DocBlock[], opts: BlocksToPlainTextOpts = {}): string {
  const hideLinks = !!opts.hideLinks;
  const includeImages = opts.includeImages !== false;
  const parts: string[] = [];

  if (opts.title) {
    parts.push(String(opts.title).trim());
    parts.push('');
  }

  if (opts.toc) {
    const headings = (blocks || []).filter(
      (block) => block.type === 'h1' || block.type === 'h2' || block.type === 'h3',
    );
    if (headings.length >= 2) {
      parts.push('Оглавление');
      headings.forEach((block) => {
        const label = runsToPlainText(block.runs || [], { hideLinks: true }) || '…';
        const indent = block.type === 'h3' ? '    ' : block.type === 'h2' ? '  ' : '';
        parts.push(`${indent}${label}`);
      });
      parts.push('');
    }
  }

  (blocks || []).forEach((block) => {
    if (!block) return;
    if (block.type === 'img') {
      if (!includeImages || !block.src) return;
      const alt = (block.alt || 'картинка').trim();
      parts.push(`[${alt}] ${block.src}`);
      parts.push('');
      return;
    }
    if (block.type === 'table' && block.rows?.length) {
      parts.push(tableToPlainText(block.rows).trimEnd());
      parts.push('');
      return;
    }
    const text = runsToPlainText(block.runs || [], { hideLinks });
    if (!text && block.type !== 'pre') return;
    if (block.type === 'h1' || block.type === 'h2' || block.type === 'h3') {
      parts.push(text);
      parts.push('');
      return;
    }
    if (block.type === 'quote') {
      parts.push(
        text
          .split('\n')
          .map((line) => `« ${line}`)
          .join('\n'),
      );
    } else if (block.type === 'pre') {
      const raw = (block.runs || []).map((run) => run.text || '').join('');
      parts.push(raw.replace(/\n$/, ''));
    } else if (block.type === 'li') {
      const depth = Math.max(0, Number(block.depth) || 0);
      const pad = '  '.repeat(depth);
      if (block.ordered) parts.push(`${pad}${block.index || 1}. ${text}`);
      else parts.push(`${pad}• ${text}`);
    } else {
      parts.push(text);
    }
    parts.push('');
  });

  return parts.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}
