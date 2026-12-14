import { buildStoreZip } from './mediaGrab';
import { looksLikeImageUrl } from './tableImages';

export interface DocRun {
  text: string;
  href?: string;
  bold?: boolean;
  italic?: boolean;
}

export type DocBlockType = 'h1' | 'h2' | 'h3' | 'p' | 'li' | 'quote' | 'pre' | 'img' | 'table';

export interface DocTableCell {
  runs: DocRun[];
  /** §7.11: picture address to embed when bytes are in `images`. */
  imageSrc?: string;
}

export interface DocBlock {
  type: DocBlockType;
  runs: DocRun[];
  /** For `table`: header row first, then one row per topic. */
  rows?: DocTableCell[][];
  ordered?: boolean;
  index?: number;
  depth?: number;
  src?: string;
  alt?: string;
}

export interface DocImage {
  data: Uint8Array;
  ext: 'png' | 'jpeg' | 'gif';
  width: number;
  height: number;
}

export interface DocOptions {
  title: string;
  source?: string;
  toc?: boolean;
}

const BLOCK_TAGS = new Set([
  'address', 'article', 'aside', 'blockquote', 'dd', 'details', 'div', 'dl', 'dt', 'fieldset',
  'figcaption', 'figure', 'footer', 'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr',
  'li', 'main', 'nav', 'ol', 'p', 'pre', 'section', 'table', 'tbody', 'thead', 'tfoot', 'tr',
  'td', 'th', 'ul', 'caption', 'summary',
]);

const SKIP_TAGS = new Set([
  'script', 'style', 'noscript', 'template', 'nav', 'header', 'footer', 'aside', 'form', 'button',
  'iframe', 'svg', 'canvas', 'video', 'audio', 'select', 'input', 'textarea', 'object', 'embed',
  'dialog', 'menu',
]);

const JUNK_ROLES = /^(navigation|banner|contentinfo|complementary|search|dialog|alertdialog|menu|menubar)$/i;
const JUNK_NAMES =
  /(^|[\s_-])(cookie|consent|banner|advert|ads?|adv|promo|sponsor|share|sharing|social|subscribe|newsletter|sidebar|breadcrumbs?|related|popup|modal|paywall|comment-form|toolbar)([\s_-]|$)/i;

/** Page chrome and ads: menus, cookie bars, share buttons, hidden blocks, our own windows. */
export function isJunkElement(el: Element): boolean {
  const tag = el.tagName.toLowerCase();
  if (SKIP_TAGS.has(tag)) return true;
  if ([...el.attributes].some((attr) => attr.name.startsWith('data-ch'))) return true;
  if ((el as HTMLElement).hidden || el.getAttribute('aria-hidden') === 'true') return true;
  const role = el.getAttribute('role') || '';
  if (JUNK_ROLES.test(role)) return true;
  const names = `${typeof el.className === 'string' ? el.className : ''} ${el.id || ''}`;
  if (names.trim() && JUNK_NAMES.test(names)) return true;
  const view = el.ownerDocument.defaultView;
  if (view) {
    const style = view.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden') return true;
  }
  return false;
}

const goodHref = (a: Element): string | undefined => {
  const raw = a.getAttribute('href') || '';
  if (!raw || raw.startsWith('#') || /^javascript:/i.test(raw)) return undefined;
  const full = (a as HTMLAnchorElement).href || raw;
  return /^(https?:|mailto:)/i.test(full) ? full : undefined;
};

/** Text pieces of inline content with links and bold/italic kept. */
function collectRuns(nodes: Node[], skipNested: boolean): DocRun[] {
  const out: DocRun[] = [];
  const visit = (node: Node, href: string | undefined, bold: boolean, italic: boolean) => {
    if (node.nodeType === 3) {
      const text = (node.nodeValue || '').replace(/\s+/g, ' ');
      if (text) out.push({ text, href, bold: bold || undefined, italic: italic || undefined });
      return;
    }
    if (node.nodeType !== 1) return;
    const el = node as Element;
    const tag = el.tagName.toLowerCase();
    if (isJunkElement(el)) return;
    if (skipNested && (tag === 'ul' || tag === 'ol')) return;
    if (tag === 'br') {
      out.push({ text: '\n' });
      return;
    }
    if (tag === 'img') return;
    const nextHref = tag === 'a' ? goodHref(el) || href : href;
    const nextBold = bold || tag === 'b' || tag === 'strong';
    const nextItalic = italic || tag === 'i' || tag === 'em';
    const edge = BLOCK_TAGS.has(tag);
    if (edge) out.push({ text: ' ' });
    el.childNodes.forEach((child) => visit(child, nextHref, nextBold, nextItalic));
    if (edge) out.push({ text: ' ' });
  };
  nodes.forEach((node) => visit(node, undefined, false, false));
  return tidyRuns(out);
}

/** One space between words, no spaces at the edges, neighbours with the same look merged. */
export function tidyRuns(runs: DocRun[]): DocRun[] {
  const merged: DocRun[] = [];
  runs.forEach((run) => {
    const last = merged[merged.length - 1];
    if (last && last.href === run.href && !!last.bold === !!run.bold && !!last.italic === !!run.italic && run.text !== '\n' && last.text !== '\n') {
      last.text += run.text;
    } else {
      merged.push({ ...run });
    }
  });
  merged.forEach((run, index) => {
    if (run.text === '\n') return;
    run.text = run.text.replace(/ {2,}/g, ' ');
    const prev = merged[index - 1];
    if ((!prev || prev.text === '\n' || prev.text.endsWith(' ')) && run.text.startsWith(' ')) run.text = run.text.slice(1);
  });
  while (merged.length && (merged[0].text === '\n' || !merged[0].text.trim())) merged.shift();
  while (merged.length && (merged[merged.length - 1].text === '\n' || !merged[merged.length - 1].text.trim())) merged.pop();
  if (merged.length) {
    const last = merged[merged.length - 1];
    last.text = last.text.replace(/\s+$/, '');
  }
  return merged.filter((run) => run.text.length > 0);
}

/** Drop hyperlinks; keep bold/italic and text. */
export function stripDocLinks(blocks: DocBlock[]): DocBlock[] {
  const stripRuns = (runs: DocRun[]) =>
    tidyRuns(runs.map((run) => ({ text: run.text, bold: run.bold, italic: run.italic })));
  return blocks.map((block) => {
    const next: DocBlock = {
      ...block,
      runs: stripRuns(block.runs || []),
    };
    if (block.rows) {
      next.rows = block.rows.map((row) =>
        row.map((cell) => ({
          ...cell,
          runs: stripRuns(cell.runs || []),
        })),
      );
    }
    return next;
  });
}

/** Plain text: no links, bold, or italic. Headings stay headings. */
export function clearDocFormatting(blocks: DocBlock[]): DocBlock[] {
  const plainRuns = (runs: DocRun[]) => tidyRuns(runs.map((run) => ({ text: run.text })));
  return blocks.map((block) => {
    const next: DocBlock = {
      ...block,
      runs: plainRuns(block.runs || []),
    };
    if (block.rows) {
      next.rows = block.rows.map((row) =>
        row.map((cell) => ({
          ...cell,
          runs: plainRuns(cell.runs || []),
        })),
      );
    }
    return next;
  });
}

export function blockText(block: DocBlock): string {
  if (block.type === 'img') return block.alt || '';
  if (block.type === 'table' && block.rows) {
    return block.rows
      .map((row) => row.map((cell) => cell.runs.map((run) => (run.text === '\n' ? ' ' : run.text)).join('').trim()).join(' | '))
      .join(' / ');
  }
  return block.runs.map((run) => (run.text === '\n' ? ' ' : run.text)).join('').trim();
}

const JUNK_PICTURE = /(pixel|spacer|tracking|1x1|blank\.gif|counter|beacon)/i;

/** A picture worth keeping: not a counter pixel, not a tiny icon. */
export function imageBlock(img: Element): DocBlock | null {
  const el = img as HTMLImageElement;
  const lazy = el.getAttribute('data-src') || el.getAttribute('data-lazy-src') || el.getAttribute('data-original') || '';
  const current = el.currentSrc || el.src || '';
  let src = current;
  if (lazy && (!current || (current.startsWith('data:') && current.length < 200))) {
    try {
      src = new URL(lazy, el.baseURI).href;
    } catch {
      src = lazy;
    }
  }
  if (!src || (src.startsWith('data:') && !src.startsWith('data:image/')) || JUNK_PICTURE.test(src)) return null;
  const width = el.naturalWidth || Number(el.getAttribute('width')) || 0;
  const height = el.naturalHeight || Number(el.getAttribute('height')) || 0;
  if (width && height && width < 48 && height < 48) return null;
  return { type: 'img', runs: [], src, alt: (el.getAttribute('alt') || '').trim() };
}

const junkBetween = (el: Element, stop: Element): boolean => {
  for (let node: Element | null = el; node && node !== stop; node = node.parentElement) {
    if (isJunkElement(node)) return true;
  }
  return false;
};

const imagesIn = (nodes: Node[]): Element[] => {
  const out: Element[] = [];
  nodes.forEach((node) => {
    if (node.nodeType !== 1) return;
    const el = node as Element;
    if (isJunkElement(el)) return;
    if (el.tagName.toLowerCase() === 'img') out.push(el);
    else el.querySelectorAll('img').forEach((img) => !junkBetween(img, el) && out.push(img));
  });
  return out;
};

/** Size and kind of a PNG, JPEG, or GIF from its first bytes; null for other formats. */
export function sniffImage(bytes: Uint8Array): Omit<DocImage, 'data'> | null {
  const b = bytes;
  if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
    const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
    return { ext: 'png', width: view.getUint32(16), height: view.getUint32(20) };
  }
  if (b.length > 10 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) {
    return { ext: 'gif', width: b[6] | (b[7] << 8), height: b[8] | (b[9] << 8) };
  }
  if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
    let at = 2;
    while (at + 9 < b.length) {
      if (b[at] !== 0xff) {
        at++;
        continue;
      }
      const marker = b[at + 1];
      const size = (b[at + 2] << 8) | b[at + 3];
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { ext: 'jpeg', height: (b[at + 5] << 8) | b[at + 6], width: (b[at + 7] << 8) | b[at + 8] };
      }
      at += 2 + size;
    }
  }
  return null;
}

const isBlockChild = (node: Node): boolean =>
  node.nodeType === 1 && BLOCK_TAGS.has((node as Element).tagName.toLowerCase());

/**
 * Article blocks in reading order. `keep` decides for each source element whether
 * its text goes in (used for a drawn region).
 */
const TOPIC_HEADER =
  /^(topic|тема|subject|title|name|replies|ответы|posts?|сообщени[яй]|author|автор|by|date|дата|size|размер|seeds?|сиды?)$/i;

const mapTopicHeader = (raw: string, col: number): string => {
  const text = raw.replace(/\s+/g, ' ').trim();
  if (/^(topic|тема|subject|title|name)$/i.test(text) || (!text && col === 0)) return 'Тема';
  if (/^(replies|ответы|posts?|сообщени[яй]|msgs?)$/i.test(text)) return 'Ответы';
  if (/^(author|автор|by|started\s*by)$/i.test(text)) return 'Автор';
  if (/^(date|дата|when|время)$/i.test(text)) return 'Дата';
  if (/^(size|размер)$/i.test(text)) return 'Размер';
  if (/^(seeds?|сиды?)$/i.test(text)) return 'Сиды';
  if (text) return text;
  return col === 0 ? 'Тема' : col === 1 ? 'Ответы' : `Колонка ${col + 1}`;
};

const tableRowElements = (table: Element): Element[] => {
  const out: Element[] = [];
  const collect = (parent: Element) => {
    [...parent.children].forEach((child) => {
      const tag = child.tagName.toLowerCase();
      if (tag === 'tr') out.push(child);
      else if (tag === 'tbody' || tag === 'thead' || tag === 'tfoot') collect(child);
    });
  };
  collect(table);
  return out;
};

const rowCells = (row: Element): Element[] =>
  [...row.children].filter(
    (cell) =>
      !isJunkElement(cell) && (cell.tagName.toLowerCase() === 'td' || cell.tagName.toLowerCase() === 'th'),
  );

const isTopicHeaderRow = (cells: Element[]): boolean => {
  if (!cells.length) return false;
  if (cells.every((cell) => cell.tagName.toLowerCase() === 'th')) return true;
  const first = (cells[0]?.textContent || '').replace(/\s+/g, ' ').trim();
  return TOPIC_HEADER.test(first) && cells.length >= 2 && !cells[0]?.querySelector('a[href]');
};

const isTopicDataRow = (cells: Element[]): boolean => {
  if (cells.length < 2 || isTopicHeaderRow(cells)) return false;
  return !!cells[0]?.querySelector('a[href]');
};

/** Forum / tracker list: one HTML table → one Word table (Тема | Ответы | …). */
export function topicTableFromElement(table: Element): DocBlock | null {
  const rows = tableRowElements(table);
  const dataRows = rows.filter((row) => isTopicDataRow(rowCells(row)));
  if (dataRows.length < 1) return null;
  const headerRow = rows.find((row) => isTopicHeaderRow(rowCells(row)));
  const width = Math.max(
    ...dataRows.map((row) => rowCells(row).length),
    headerRow ? rowCells(headerRow).length : 0,
  );
  if (width < 2) return null;

  const headers: DocTableCell[] = [];
  for (let col = 0; col < width; col++) {
    const raw = headerRow ? (rowCells(headerRow)[col]?.textContent || '') : '';
    headers.push({ runs: [{ text: mapTopicHeader(raw, col), bold: true }] });
  }

  const body: DocTableCell[][] = dataRows.map((row) => {
    const cells = rowCells(row);
    const out: DocTableCell[] = [];
    for (let col = 0; col < width; col++) {
      const cell = cells[col];
      if (!cell) {
        out.push({ runs: [] });
        continue;
      }
      if (col === 0) {
        const link = cell.querySelector('a[href]');
        if (link) {
          const titleRuns = collectRuns([link], false);
          const noteBits = collectRuns(
            [...cell.childNodes].filter(
              (node) => node !== link && !(node.nodeType === 1 && (node as Element).contains(link)),
            ),
            false,
          ).filter((run) => run.text.trim() && run.text !== '\n');
          const runs: DocRun[] = [...titleRuns];
          noteBits.forEach((run) => {
            runs.push({ text: ' — ' });
            runs.push(run);
          });
          out.push({ runs: tidyRuns(runs) });
          continue;
        }
      }
      const plain = (cell.textContent || '').replace(/\s+/g, ' ').trim();
      out.push({ runs: plain ? [{ text: plain }] : [] });
    }
    return out;
  });

  return { type: 'table', runs: [], rows: [headers, ...body] };
}

export function blocksFromElement(rootEl: Element, keep?: (el: Element) => boolean): DocBlock[] {
  const out: DocBlock[] = [];
  const push = (source: Element, block: DocBlock) => {
    if (block.type === 'table') {
      if (!block.rows?.length) return;
    } else if (block.type !== 'img' && (!block.runs.length || !blockText(block))) {
      return;
    }
    if (keep && !keep(source)) return;
    out.push(block);
  };
  const pushImages = (nodes: Node[]) => {
    imagesIn(nodes).forEach((img) => {
      const block = imageBlock(img);
      if (block) push(img, block);
    });
  };
  const flushInline = (parent: Element, nodes: Node[]) => {
    if (!nodes.length) return;
    push(parent, { type: 'p', runs: collectRuns(nodes, false) });
    pushImages(nodes);
    nodes.length = 0;
  };
  const walkList = (list: Element, depth: number) => {
    const ordered = list.tagName.toLowerCase() === 'ol';
    let index = 0;
    [...list.children].forEach((child) => {
      if (child.tagName.toLowerCase() !== 'li' || isJunkElement(child)) return;
      index++;
      push(child, { type: 'li', runs: collectRuns([...child.childNodes], true), ordered, index, depth });
      [...child.children].forEach((inner) => {
        const tag = inner.tagName.toLowerCase();
        if (tag === 'ul' || tag === 'ol') walkList(inner, depth + 1);
      });
    });
  };
  const walk = (el: Element) => {
    if (isJunkElement(el)) return;
    const tag = el.tagName.toLowerCase();
    const heading = tag.match(/^h([1-6])$/);
    if (heading) {
      const level = Math.min(3, Number(heading[1]));
      push(el, { type: (`h${level}` as DocBlockType), runs: collectRuns([...el.childNodes], false) });
      return;
    }
    if (tag === 'ul' || tag === 'ol') {
      walkList(el, 0);
      return;
    }
    if (tag === 'pre') {
      const text = (el.textContent || '').replace(/\s+$/, '');
      push(el, { type: 'pre', runs: text ? [{ text }] : [] });
      return;
    }
    if (tag === 'table') {
      const topic = topicTableFromElement(el);
      if (topic) {
        push(el, topic);
        return;
      }
    }
    if (tag === 'tr') {
      const cells = rowCells(el);
      if (!cells.length || isTopicHeaderRow(cells)) return;
      const runs: DocRun[] = [];
      cells.forEach((cell) => {
        const cellRuns = collectRuns([...cell.childNodes], false);
        if (!cellRuns.length) return;
        if (runs.length) runs.push({ text: ' · ' });
        runs.push(...cellRuns);
      });
      push(el, { type: 'p', runs: tidyRuns(runs) });
      return;
    }
    if (tag === 'hr') return;
    if (tag === 'img') {
      pushImages([el]);
      return;
    }
    const hasBlock = [...el.childNodes].some((node) => isBlockChild(node) && !isJunkElement(node as Element));
    if (!hasBlock) {
      push(el, { type: tag === 'blockquote' ? 'quote' : 'p', runs: collectRuns([...el.childNodes], false) });
      pushImages([...el.childNodes]);
      return;
    }
    const pending: Node[] = [];
    el.childNodes.forEach((node) => {
      if (isBlockChild(node)) {
        flushInline(el, pending);
        walk(node as Element);
      } else {
        pending.push(node);
      }
    });
    flushInline(el, pending);
  };
  walk(rootEl);
  return out;
}

const paragraphWeight = (el: Element): number => {
  let score = 0;
  el.querySelectorAll('p, li, h2, h3, pre, blockquote, tr').forEach((node) => {
    score += Math.min(400, (node.textContent || '').trim().length);
  });
  return score;
};

/** The element that holds the article: <article>, <main>, or the densest text block. */
export function pickMainContent(doc: Document): Element {
  const articles = [...doc.querySelectorAll('article')].filter((el) => !isJunkElement(el));
  if (articles.length === 1) return articles[0];
  if (articles.length > 1) {
    const box = articles[0].parentElement;
    if (box && articles.every((el) => el.parentElement === box)) return box;
  }
  const main = doc.querySelector('main, [role="main"]');
  if (main && !isJunkElement(main)) return main;
  let best: Element = doc.body;
  const total = paragraphWeight(doc.body) || 1;
  doc.body.querySelectorAll('div, section').forEach((el) => {
    if (!best.contains(el) || isJunkElement(el)) return;
    if (paragraphWeight(el) >= total * 0.7) best = el;
  });
  return best;
}

export function countLinks(blocks: DocBlock[]): number {
  const seen = new Set<string>();
  const add = (runs: DocRun[]) => runs.forEach((run) => run.href && seen.add(run.href));
  blocks.forEach((block) => {
    add(block.runs);
    block.rows?.forEach((row) => row.forEach((cell) => add(cell.runs)));
  });
  return seen.size;
}

export function hasEnoughHeadingsForToc(blocks: DocBlock[]): boolean {
  return blocks.filter((block) => block.type === 'h1' || block.type === 'h2' || block.type === 'h3').length >= 3;
}

export function safeFileName(title: string, fallback = 'document'): string {
  const clean = String(title || '')
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80)
    .trim();
  return clean || fallback;
}

export function escapeXml(text: string): string {
  return String(text)
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const LINK_TYPE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink';
const IMAGE_TYPE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image';

const STYLE_OF: Record<DocBlockType, string> = {
  img: 'Normal',
  h1: 'Heading1',
  h2: 'Heading2',
  h3: 'Heading3',
  p: 'Normal',
  li: 'ListParagraph',
  quote: 'Quote',
  pre: 'Code',
  table: 'Normal',
};

const WP = 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing';
const A = 'http://schemas.openxmlformats.org/drawingml/2006/main';
const PIC = 'http://schemas.openxmlformats.org/drawingml/2006/picture';
const EMU_PER_PX = 9525;
const PAGE_WIDTH_PX = 640;

export interface DocMedia {
  src: string;
  id: string;
  file: string;
}

const pictureXml = (
  id: string,
  n: number,
  image: Omit<DocImage, 'data'>,
  alt: string,
  maxEdge = PAGE_WIDTH_PX,
) => {
  const edge = Math.max(1, image.width, image.height);
  const scale = edge > maxEdge ? maxEdge / edge : 1;
  const cx = Math.max(1, Math.round(image.width * scale * EMU_PER_PX));
  const cy = Math.max(1, Math.round(image.height * scale * EMU_PER_PX));
  return (
    `<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/>` +
    `<wp:docPr id="${n}" name="Picture ${n}" descr="${escapeXml(alt)}"/>` +
    `<wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>` +
    `<a:graphic><a:graphicData uri="${PIC}"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="image${n}"/><pic:cNvPicPr/></pic:nvPicPr>` +
    `<pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>` +
    `<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>` +
    `</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`
  );
};

/** Flat Excel-like grid → one Word table. Picture URLs become thumbs + «Открыть». */
export function gridToDocTable(rows: string[][]): DocBlock {
  const tableRows = rows.map((row) =>
    row.map((cell) => {
      const raw = String(cell ?? '');
      if (looksLikeImageUrl(raw)) {
        return { runs: [{ text: 'Открыть', href: raw }], imageSrc: raw } satisfies DocTableCell;
      }
      return { runs: raw ? [{ text: raw }] : [] } satisfies DocTableCell;
    }),
  );
  return { type: 'table', runs: [], rows: tableRows };
}

/** document.xml, its link list, and the pictures it uses. Pictures missing from `images` are left out. */
export function buildDocumentXml(
  blocks: DocBlock[],
  opts: DocOptions,
  images: Record<string, Omit<DocImage, 'data'>> = {},
): { xml: string; links: string[]; media: DocMedia[] } {
  const media: DocMedia[] = [];
  const links: string[] = [];
  const linkId = (href: string) => {
    let index = links.indexOf(href);
    if (index < 0) {
      links.push(href);
      index = links.length - 1;
    }
    return 'rIdL' + (index + 1);
  };
  const runXml = (run: DocRun, linkStyle = false) => {
    if (run.text === '\n') return '<w:r><w:br/></w:r>';
    const props =
      (linkStyle ? '<w:rStyle w:val="Hyperlink"/>' : '') + (run.bold ? '<w:b/>' : '') + (run.italic ? '<w:i/>' : '');
    const lines = run.text.split('\n');
    const body = lines
      .map((line, index) => (index ? '<w:br/>' : '') + `<w:t xml:space="preserve">${escapeXml(line)}</w:t>`)
      .join('');
    return `<w:r>${props ? `<w:rPr>${props}</w:rPr>` : ''}${body}</w:r>`;
  };
  const runsXml = (runs: DocRun[]) =>
    runs
      .map((run) => (run.href ? `<w:hyperlink r:id="${linkId(run.href)}" w:history="1">${runXml(run, true)}</w:hyperlink>` : runXml(run)))
      .join('');
  const para = (style: string, inner: string, extra = '') =>
    `<w:p><w:pPr><w:pStyle w:val="${style}"/>${extra}</w:pPr>${inner}</w:p>`;

  const parts: string[] = [];
  parts.push(para('Title', runXml({ text: opts.title || 'Документ' })));
  if (opts.source) {
    parts.push(para('Normal', runXml({ text: 'Источник: ' }) + runsXml([{ text: opts.source, href: opts.source }])));
  }
  const headings = blocks
    .map((block, index) => ({ block, index }))
    .filter(({ block }) => block.type === 'h1' || block.type === 'h2' || block.type === 'h3');
  if (opts.toc && headings.length) {
    parts.push(para('TOCHeading', runXml({ text: 'Оглавление' })));
    headings.forEach(({ block, index }) => {
      const depth = Number(block.type.slice(1)) - 1;
      parts.push(
        para(
          'Normal',
          `<w:hyperlink w:anchor="_ch${index}" w:history="1">${runXml({ text: blockText(block) }, true)}</w:hyperlink>`,
          `<w:ind w:left="${depth * 360}"/>`,
        ),
      );
    });
  }
  const tableXml = (rows: DocTableCell[][]) => {
    const borders =
      '<w:tblBorders>' +
      ['top', 'left', 'bottom', 'right', 'insideH', 'insideV']
        .map((edge) => `<w:${edge} w:val="single" w:sz="4" w:space="0" w:color="999999"/>`)
        .join('') +
      '</w:tblBorders>';
    const body = rows
      .map((row) => {
        const cells = row
          .map((cell) => {
            let inner = '';
            if (cell.imageSrc) {
              const image = images[cell.imageSrc];
              if (image) {
                let entry = media.find((item) => item.src === cell.imageSrc);
                if (!entry) {
                  const n = media.length + 1;
                  entry = {
                    src: cell.imageSrc,
                    id: `rIdImg${n}`,
                    file: `media/image${n}.${image.ext}`,
                  };
                  media.push(entry);
                }
                inner += pictureXml(entry.id, media.length, image, 'Фото', 120);
              }
            }
            if (cell.runs.length) inner += runsXml(cell.runs);
            if (!inner) inner = runXml({ text: '' });
            return `<w:tc><w:tcPr><w:tcW w:w="0" w:type="auto"/></w:tcPr>${para('Normal', inner)}</w:tc>`;
          })
          .join('');
        return `<w:tr>${cells}</w:tr>`;
      })
      .join('');
    return `<w:tbl><w:tblPr><w:tblW w:w="0" w:type="auto"/>${borders}<w:tblLook w:val="04A0"/></w:tblPr>${body}</w:tbl>`;
  };
  blocks.forEach((block, index) => {
    const style = STYLE_OF[block.type];
    if (block.type === 'img') {
      const image = block.src ? images[block.src] : undefined;
      if (!image || !block.src) return;
      let entry = media.find((item) => item.src === block.src);
      if (!entry) {
        const n = media.length + 1;
        entry = { src: block.src, id: `rIdImg${n}`, file: `media/image${n}.${image.ext}` };
        media.push(entry);
      }
      parts.push(para('Normal', pictureXml(entry.id, index + 1, image, block.alt || ''), '<w:jc w:val="center"/>'));
      return;
    }
    if (block.type === 'table' && block.rows?.length) {
      parts.push(tableXml(block.rows));
      return;
    }
    if (block.type === 'h1' || block.type === 'h2' || block.type === 'h3') {
      parts.push(
        para(style, `<w:bookmarkStart w:id="${index}" w:name="_ch${index}"/>${runsXml(block.runs)}<w:bookmarkEnd w:id="${index}"/>`),
      );
      return;
    }
    if (block.type === 'li') {
      const depth = block.depth || 0;
      const marker = block.ordered ? `${block.index || 1}. ` : '• ';
      parts.push(
        para(style, runXml({ text: marker }) + runsXml(block.runs), `<w:ind w:left="${360 * (depth + 1)}" w:hanging="360"/>`),
      );
      return;
    }
    parts.push(para(style, runsXml(block.runs)));
  });
  const sect =
    '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="709" w:footer="709" w:gutter="0"/></w:sectPr>';
  const xml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    `<w:document xmlns:w="${W}" xmlns:r="${R}" xmlns:wp="${WP}" xmlns:a="${A}" xmlns:pic="${PIC}"><w:body>${parts.join('')}${sect}</w:body></w:document>`;
  return { xml, links, media };
}

const STYLES_XML =
  '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
  `<w:styles xmlns:w="${W}">` +
  '<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="ru-RU"/></w:rPr></w:rPrDefault>' +
  '<w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>' +
  '<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>' +
  '<w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:spacing w:after="240"/></w:pPr><w:rPr><w:b/><w:sz w:val="40"/><w:szCs w:val="40"/></w:rPr></w:style>' +
  '<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="360" w:after="120"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style>' +
  '<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="240" w:after="120"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="28"/><w:szCs w:val="28"/></w:rPr></w:style>' +
  '<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>' +
  '<w:style w:type="paragraph" w:styleId="TOCHeading"><w:name w:val="TOC Heading"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:rPr><w:b/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style>' +
  '<w:style w:type="paragraph" w:styleId="ListParagraph"><w:name w:val="List Paragraph"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="60"/></w:pPr></w:style>' +
  '<w:style w:type="paragraph" w:styleId="Quote"><w:name w:val="Quote"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="567"/></w:pPr><w:rPr><w:i/><w:color w:val="555555"/></w:rPr></w:style>' +
  '<w:style w:type="paragraph" w:styleId="Code"><w:name w:val="Code"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="0"/></w:pPr><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas" w:cs="Consolas"/><w:sz w:val="20"/><w:szCs w:val="20"/></w:rPr></w:style>' +
  '<w:style w:type="character" w:styleId="Hyperlink"><w:name w:val="Hyperlink"/><w:rPr><w:color w:val="0563C1"/><w:u w:val="single"/></w:rPr></w:style>' +
  '</w:styles>';

/** A real .docx: Word opens it as a document, links stay clickable. */
export function buildDocx(blocks: DocBlock[], opts: DocOptions, images: Record<string, DocImage> = {}): Uint8Array {
  const { xml, links, media } = buildDocumentXml(blocks, opts, images);
  const enc = new TextEncoder();
  const head = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const types =
    head +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Default Extension="png" ContentType="image/png"/>' +
    '<Default Extension="jpeg" ContentType="image/jpeg"/>' +
    '<Default Extension="gif" ContentType="image/gif"/>' +
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
    '<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>' +
    '</Types>';
  const rootRels =
    head +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
    '</Relationships>';
  const docRels =
    head +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    links
      .map((href, index) => `<Relationship Id="rIdL${index + 1}" Type="${LINK_TYPE}" Target="${escapeXml(href)}" TargetMode="External"/>`)
      .join('') +
    media.map((item) => `<Relationship Id="${item.id}" Type="${IMAGE_TYPE}" Target="${item.file}"/>`).join('') +
    '</Relationships>';
  return buildStoreZip([
    { name: '[Content_Types].xml', data: enc.encode(types) },
    { name: '_rels/.rels', data: enc.encode(rootRels) },
    { name: 'word/document.xml', data: enc.encode(xml) },
    { name: 'word/_rels/document.xml.rels', data: enc.encode(docRels) },
    { name: 'word/styles.xml', data: enc.encode(STYLES_XML) },
    ...media.map((item) => ({ name: `word/${item.file}`, data: images[item.src].data })),
  ]);
}

const escapeHtml = (text: string) =>
  String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Clean page for the browser print window: the person picks «Save as PDF». */
export function buildPrintHtml(blocks: DocBlock[], opts: DocOptions): string {
  const runsHtml = (runs: DocRun[]) =>
    runs
      .map((run) => {
        if (run.text === '\n') return '<br>';
        let html = escapeHtml(run.text).replace(/\n/g, '<br>');
        if (run.bold) html = `<b>${html}</b>`;
        if (run.italic) html = `<i>${html}</i>`;
        if (run.href) html = `<a href="${escapeHtml(run.href)}">${html}</a>`;
        return html;
      })
      .join('');
  const body: string[] = [`<h1 class="title">${escapeHtml(opts.title || 'Документ')}</h1>`];
  if (opts.source) {
    body.push(`<p class="src">Источник: <a href="${escapeHtml(opts.source)}">${escapeHtml(opts.source)}</a></p>`);
  }
  const headings = blocks
    .map((block, index) => ({ block, index }))
    .filter(({ block }) => block.type === 'h1' || block.type === 'h2' || block.type === 'h3');
  if (opts.toc && headings.length) {
    body.push('<nav class="toc"><p class="toc-title">Оглавление</p>');
    headings.forEach(({ block, index }) => {
      body.push(`<p class="toc-${block.type}"><a href="#ch${index}">${escapeHtml(blockText(block))}</a></p>`);
    });
    body.push('</nav>');
  }
  blocks.forEach((block, index) => {
    const inner = runsHtml(block.runs);
    if (block.type === 'img') {
      if (block.src) body.push(`<p class="img"><img src="${escapeHtml(block.src)}" alt="${escapeHtml(block.alt || '')}"></p>`);
    } else if (block.type === 'table' && block.rows?.length) {
      const rowsHtml = block.rows
        .map((row, rowIndex) => {
          const tag = rowIndex === 0 ? 'th' : 'td';
          const cells = row.map((cell) => `<${tag}>${runsHtml(cell.runs)}</${tag}>`).join('');
          return `<tr>${cells}</tr>`;
        })
        .join('');
      body.push(`<table class="data">${rowsHtml}</table>`);
    } else if (block.type === 'h1' || block.type === 'h2' || block.type === 'h3') {
      const level = Number(block.type.slice(1)) + 1;
      body.push(`<h${level} id="ch${index}">${inner}</h${level}>`);
    } else if (block.type === 'li') {
      const marker = block.ordered ? `${block.index || 1}. ` : '• ';
      body.push(`<p class="li" style="margin-left:${1.2 * ((block.depth || 0) + 1)}em">${marker}${inner}</p>`);
    } else if (block.type === 'quote') {
      body.push(`<blockquote>${inner}</blockquote>`);
    } else if (block.type === 'pre') {
      body.push(`<pre>${escapeHtml(block.runs.map((run) => run.text).join(''))}</pre>`);
    } else {
      body.push(`<p>${inner}</p>`);
    }
  });
  return (
    '<!doctype html><html lang="ru"><head><meta charset="utf-8">' +
    `<title>${escapeHtml(safeFileName(opts.title))}</title>` +
    '<style>@page{size:A4;margin:2cm}body{font:12pt/1.5 Calibri,Arial,sans-serif;color:#111;max-width:46em;margin:0 auto}' +
    'h1.title{font-size:20pt;margin:0 0 .4em}h2{font-size:16pt;margin:1.2em 0 .4em}h3{font-size:14pt;margin:1em 0 .3em}h4{font-size:12pt;margin:.8em 0 .3em}' +
    'p{margin:0 0 .5em}.li{text-indent:-1em;padding-left:1em}.src{color:#555;font-size:10pt}a{color:#0563c1}' +
    'blockquote{margin:0 0 .5em 1.5em;font-style:italic;color:#555}pre{font:10pt Consolas,monospace;white-space:pre-wrap}' +
    '.toc{margin:0 0 1em}.toc-title{font-weight:bold}.toc-h2{margin-left:1em}.toc-h3{margin-left:2em}h2,h3,h4{break-after:avoid}' +
    '.img{text-align:center;break-inside:avoid}.img img{max-width:100%;height:auto}' +
    'table.data{border-collapse:collapse;width:100%;margin:0 0 .8em;font-size:11pt}' +
    'table.data th,table.data td{border:1px solid #999;padding:4px 8px;text-align:left;vertical-align:top}' +
    'table.data th{background:#f0f0f0;font-weight:700}</style>' +
    `</head><body>${body.join('')}</body></html>`
  );
}
