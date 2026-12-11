/**
 * @vitest-environment jsdom
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  blockText,
  blocksFromElement,
  buildDocumentXml,
  buildDocx,
  buildPrintHtml,
  countLinks,
  hasEnoughHeadingsForToc,
  pickMainContent,
  safeFileName,
  sniffImage,
  type DocBlock,
} from '../../src/core/textDoc';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const fixture = (name: string) => readFileSync(join(root, 'tests/fixtures/text-doc', name), 'utf8');
const load = (name: string) => {
  document.body.innerHTML = fixture(name);
  return document;
};
const summary = (blocks: DocBlock[]) =>
  blocks.map((block) => `${block.type}${block.type === 'li' ? `${block.ordered ? '#' : '*'}${block.depth}` : ''}: ${blockText(block)}`);

describe('text to document: reading the page', () => {
  it('keeps the article and drops menus, cookies, ads, hidden text, and share buttons', () => {
    const doc = load('article.html');
    const main = pickMainContent(doc);
    expect(main.tagName).toBe('ARTICLE');
    expect(summary(blocksFromElement(main))).toEqual([
      'h1: Sample guide',
      'p: Intro with a useful link and bold words.',
      'h2: First part',
      'p: Line one Line two',
      'li*0: Point A',
      'li*0: Point B',
      'li#1: Sub one',
      'li#1: Sub two',
      'h2: Second part',
      'quote: Quoted thought',
      'p: Loose text here',
      'p: Inner paragraph',
      'p: tail',
      'pre: code  line\n  second',
      'h3: Small part',
      'p: Tom & Jerry <3',
    ]);
  });

  it('keeps live links, bold, italic, and line breaks inside a paragraph', () => {
    const blocks = blocksFromElement(pickMainContent(load('article.html')));
    expect(blocks[1].runs).toEqual([
      { text: 'Intro with a ' },
      { text: 'useful link', href: 'https://example.com/more' },
      { text: ' and ' },
      { text: 'bold', bold: true },
      { text: ' words.' },
    ]);
    expect(blocks[3].runs.map((run) => run.text)).toEqual(['Line one', '\n', 'Line two']);
    expect(blocks[10].runs[1]).toEqual({ text: 'here', italic: true });
    expect(blocks[6]).toMatchObject({ ordered: true, index: 1, depth: 1 });
    expect(countLinks(blocks)).toBe(1);
    expect(hasEnoughHeadingsForToc(blocks)).toBe(true);
  });

  it('turns a forum list into one line per topic with its link', () => {
    const doc = load('topics.html');
    const main = pickMainContent(doc);
    expect(main.id).toBe('content');
    const blocks = blocksFromElement(main);
    expect(summary(blocks)).toEqual([
      'h1: Demo forum section',
      'p: Topic · Replies',
      'p: First demo topic Short note one · 12',
      'p: Second demo topic · 3',
      'p: Third demo topic — started by Sample user',
    ]);
    expect(blocks[2].runs[0]).toEqual({ text: 'First demo topic', href: 'https://forum.example/t/1001' });
    expect(countLinks(blocks)).toBe(3);
    expect(hasEnoughHeadingsForToc(blocks)).toBe(false);
  });

  it('takes only the blocks inside a drawn region', () => {
    const main = pickMainContent(load('article.html'));
    const blocks = blocksFromElement(main, (el) => /part/i.test(el.textContent || '') && /^H/.test(el.tagName));
    expect(summary(blocks)).toEqual(['h2: First part', 'h2: Second part', 'h3: Small part']);
  });

  it('makes a file name Windows accepts', () => {
    expect(safeFileName('Guide: part 1/2 <draft>?')).toBe('Guide part 1 2 draft');
    expect(safeFileName('   ')).toBe('document');
  });
});

const png = (width: number, height: number) => {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
};

describe('text to document: pictures', () => {
  it('keeps article pictures in place and drops pixels, icons, and ads', () => {
    const main = pickMainContent(load('pictures.html'));
    const blocks = blocksFromElement(main);
    expect(blocks.map((block) => (block.type === 'img' ? `img: ${block.src} (${block.alt})` : `${block.type}: ${blockText(block)}`))).toEqual([
      'h1: Picture story',
      'p: Before picture',
      'img: https://img.example/big.png (Big chart)',
      'img: https://img.example/photo.jpg (Photo)',
      'p: Photo caption',
      'p: Text with icon inside',
      `img: ${new URL('/lazy/real.jpg', location.href).href} (Lazy)`,
    ]);
  });

  it('reads the size of PNG, GIF, and JPEG files from their first bytes', () => {
    expect(sniffImage(png(800, 400))).toEqual({ ext: 'png', width: 800, height: 400 });
    expect(sniffImage(new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x2c, 0x01, 0xc8, 0x00, 0]))).toEqual({
      ext: 'gif',
      width: 300,
      height: 200,
    });
    const jpeg = new Uint8Array([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x01, 0xe0, 0x02, 0x80, 0x03, 0, 0,
    ]);
    expect(sniffImage(jpeg)).toEqual({ ext: 'jpeg', width: 640, height: 480 });
    expect(sniffImage(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBe(null);
  });

  it('puts a picture into Word no wider than the page and skips a picture the site did not give', () => {
    const blocks: DocBlock[] = [
      { type: 'p', runs: [{ text: 'Before' }] },
      { type: 'img', runs: [], src: 'https://img.example/big.png', alt: 'Big & wide' },
      { type: 'img', runs: [], src: 'https://img.example/missing.jpg', alt: 'Missing' },
      { type: 'img', runs: [], src: 'https://img.example/big.png', alt: 'Again' },
    ];
    const images = { 'https://img.example/big.png': { data: png(800, 400), ext: 'png' as const, width: 800, height: 400 } };
    const { xml, media } = buildDocumentXml(blocks, { title: 'Pics' }, images);
    expect(media).toEqual([{ src: 'https://img.example/big.png', id: 'rIdImg1', file: 'media/image1.png' }]);
    expect(xml.match(/<w:drawing>/g)).toHaveLength(2);
    expect(xml).toContain('<wp:extent cx="6096000" cy="3048000"/>');
    expect(xml).toContain('descr="Big &amp; wide"');
    expect(xml).not.toContain('Missing');
    const text = new TextDecoder().decode(buildDocx(blocks, { title: 'Pics' }, images));
    expect(text).toContain('word/media/image1.png');
    expect(text).toContain('Target="media/image1.png"');
    expect(text).toContain('<Default Extension="png" ContentType="image/png"/>');
    const html = buildPrintHtml(blocks, { title: 'Pics' });
    expect(html).toContain('<img src="https://img.example/big.png" alt="Big &amp; wide">');
  });
});

describe('text to document: Word and PDF', () => {
  const blocks: DocBlock[] = [
    { type: 'h1', runs: [{ text: 'Chapter' }] },
    { type: 'p', runs: [{ text: 'See ' }, { text: 'site', href: 'https://example.com/?a=1&b=2' }, { text: ' now', bold: true }] },
    { type: 'h2', runs: [{ text: 'Part <2>' }] },
    { type: 'li', runs: [{ text: 'Item' }], ordered: true, index: 3, depth: 1 },
    { type: 'h3', runs: [{ text: 'End' }] },
  ];

  it('writes Word paragraphs with heading styles, live links, and a table of contents', () => {
    const { xml, links } = buildDocumentXml(blocks, { title: 'Demo doc', source: 'https://example.com/page', toc: true });
    expect(links).toEqual(['https://example.com/page', 'https://example.com/?a=1&b=2']);
    expect(xml).toContain('<w:pStyle w:val="Title"/>');
    expect(xml).toContain('<w:pStyle w:val="Heading1"/>');
    expect(xml).toContain('<w:pStyle w:val="Heading3"/>');
    expect(xml).toContain('<w:hyperlink r:id="rIdL2" w:history="1">');
    expect(xml).toContain('Part &lt;2&gt;');
    expect(xml).toContain('Оглавление');
    expect(xml).toContain('w:anchor="_ch2"');
    expect(xml).toContain('w:name="_ch2"');
    expect(xml).toContain('3. ');
    expect(xml).toContain('<w:b/>');
    expect(buildDocumentXml(blocks, { title: 'Demo doc', toc: false }).xml).not.toContain('Оглавление');
  });

  it('packs a .docx with every part Word needs', () => {
    const bytes = buildDocx(blocks, { title: 'Demo doc', toc: true });
    const text = new TextDecoder().decode(bytes);
    ['[Content_Types].xml', '_rels/.rels', 'word/document.xml', 'word/_rels/document.xml.rels', 'word/styles.xml'].forEach(
      (name) => expect(text).toContain(name),
    );
    expect(text).toContain('Target="https://example.com/?a=1&amp;b=2" TargetMode="External"');
    expect(new DataView(bytes.buffer).getUint32(0, true)).toBe(0x04034b50);
  });

  it('builds a clean print page with escaped text and working contents links', () => {
    const html = buildPrintHtml(blocks, { title: 'Demo: doc', source: 'https://example.com/page', toc: true });
    expect(html).toContain('<title>Demo doc</title>');
    expect(html).toContain('<h2 id="ch0">Chapter</h2>');
    expect(html).toContain('<a href="#ch2">Part &lt;2&gt;</a>');
    expect(html).toContain('<a href="https://example.com/?a=1&amp;b=2">site</a>');
    expect(html).toContain('<b> now</b>');
    expect(html).not.toContain('<script');
  });
});
