import type { DocBlock, DocRun, DocTableCell } from './textDoc';

/** Escape characters that break Markdown tables / inline markup. */
export function escapeMarkdownCell(text: string): string {
  return String(text || '')
    .replace(/\r\n|\r|\n/g, ' ')
    .replace(/\|/g, '\\|')
    .trim();
}

function escapeInline(text: string): string {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\*/g, '\\*')
    .replace(/_/g, '\\_')
    .replace(/`/g, '\\`')
    .replace(/\[/g, '\\[')
    .replace(/\]/g, '\\]');
}

/** One inline run → Markdown (links, bold, italic). */
export function runsToMarkdown(runs: DocRun[], opts?: { hideLinks?: boolean }): string {
  const hideLinks = !!opts?.hideLinks;
  return (runs || [])
    .map((run) => {
      let text = escapeInline(run.text || '');
      if (!text) return '';
      if (run.bold && run.italic) text = `***${text}***`;
      else if (run.bold) text = `**${text}**`;
      else if (run.italic) text = `*${text}*`;
      if (run.href && !hideLinks) {
        const href = String(run.href).replace(/\)/g, '%29');
        text = `[${text}](${href})`;
      }
      return text;
    })
    .join('')
    .replace(/[ \t]+\n/g, '\n')
    .trim();
}

function cellText(cell: DocTableCell | string): string {
  if (typeof cell === 'string') return escapeMarkdownCell(cell);
  const runs = cell?.runs || [];
  const plain = runs.map((run) => run.text || '').join('');
  return escapeMarkdownCell(plain);
}

/**
 * Grid of strings (or Doc table cells) → GitHub-flavored Markdown table.
 * First row is the header.
 */
export function tableToMarkdown(rows: Array<Array<string | DocTableCell>>): string {
  const list = (rows || []).filter((row) => Array.isArray(row));
  if (!list.length) return '';
  const width = Math.max(...list.map((row) => row.length), 1);
  const pad = (row: Array<string | DocTableCell>) => {
    const out = row.map(cellText);
    while (out.length < width) out.push('');
    return out;
  };
  const lines = list.map(pad);
  const header = lines[0];
  const body = lines.slice(1);
  const sep = header.map(() => '---');
  const fmt = (cells: string[]) => `| ${cells.join(' | ')} |`;
  return [fmt(header), fmt(sep), ...body.map(fmt)].join('\n');
}

export type BlocksToMarkdownOpts = {
  title?: string;
  toc?: boolean;
  hideLinks?: boolean;
  includeImages?: boolean;
};

/**
 * Article blocks (same model as Word) → Markdown document.
 */
export function blocksToMarkdown(blocks: DocBlock[], opts: BlocksToMarkdownOpts = {}): string {
  const hideLinks = !!opts.hideLinks;
  const includeImages = opts.includeImages !== false;
  const parts: string[] = [];

  if (opts.title) {
    parts.push(`# ${escapeInline(opts.title)}`);
    parts.push('');
  }

  if (opts.toc) {
    const headings = (blocks || []).filter(
      (block) => block.type === 'h1' || block.type === 'h2' || block.type === 'h3',
    );
    if (headings.length >= 2) {
      parts.push('## Оглавление');
      headings.forEach((block) => {
        const label = runsToMarkdown(block.runs || [], { hideLinks: true }) || '…';
        const indent = block.type === 'h3' ? '  - ' : block.type === 'h2' ? '- ' : '- ';
        parts.push(`${indent}${label}`);
      });
      parts.push('');
    }
  }

  (blocks || []).forEach((block) => {
    if (!block) return;
    if (block.type === 'img') {
      if (!includeImages || !block.src) return;
      const alt = escapeInline(block.alt || 'картинка');
      parts.push(`![${alt}](${block.src})`);
      parts.push('');
      return;
    }
    if (block.type === 'table' && block.rows?.length) {
      parts.push(tableToMarkdown(block.rows));
      parts.push('');
      return;
    }
    const text = runsToMarkdown(block.runs || [], { hideLinks });
    if (!text && block.type !== 'pre') return;
    if (block.type === 'h1') parts.push(`# ${text}`);
    else if (block.type === 'h2') parts.push(`## ${text}`);
    else if (block.type === 'h3') parts.push(`### ${text}`);
    else if (block.type === 'quote') parts.push(`> ${text.replace(/\n/g, '\n> ')}`);
    else if (block.type === 'pre') {
      const raw = (block.runs || []).map((run) => run.text || '').join('');
      parts.push('```');
      parts.push(raw.replace(/\n$/, ''));
      parts.push('```');
    } else if (block.type === 'li') {
      const depth = Math.max(0, Number(block.depth) || 0);
      const pad = '  '.repeat(depth);
      if (block.ordered) {
        parts.push(`${pad}${block.index || 1}. ${text}`);
      } else {
        parts.push(`${pad}- ${text}`);
      }
    } else {
      parts.push(text);
    }
    parts.push('');
  });

  return parts.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}
