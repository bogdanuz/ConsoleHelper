import { describe, expect, it } from 'vitest';
import {
  blocksToHtml,
  escapeHtmlText,
  runsToHtml,
  tableToHtml,
} from '../../src/core/toHtml';
import type { DocBlock } from '../../src/core/textDoc';

describe('toHtml', () => {
  it('escapes HTML specials', () => {
    expect(escapeHtmlText('a <b> & "c"')).toBe('a &lt;b&gt; &amp; &quot;c&quot;');
  });

  it('builds a clean HTML table with thead', () => {
    const html = tableToHtml([
      ['Название', 'Цена'],
      ['Sample <item>', '100'],
      ['ID-1001', '200'],
    ]);
    expect(html).toContain('<thead><tr><th>Название</th><th>Цена</th></tr></thead>');
    expect(html).toContain('<td>Sample &lt;item&gt;</td>');
    expect(html).toContain('<td>ID-1001</td>');
    expect(html).not.toContain('mso-number-format');
  });

  it('renders runs with bold and links', () => {
    expect(
      runsToHtml([
        { text: 'Hello', bold: true },
        { text: ' ' },
        { text: 'world', href: 'https://example.com/a' },
      ]),
    ).toBe('<strong>Hello</strong> <a href="https://example.com/a">world</a>');
  });

  it('turns article blocks into an HTML document', () => {
    const blocks: DocBlock[] = [
      { type: 'h1', runs: [{ text: 'Demo title' }] },
      { type: 'p', runs: [{ text: 'First paragraph.' }] },
      { type: 'li', runs: [{ text: 'One' }], ordered: false, depth: 0 },
      { type: 'li', runs: [{ text: 'Two' }], ordered: false, depth: 0 },
      { type: 'quote', runs: [{ text: 'Said so' }] },
    ];
    const html = blocksToHtml(blocks, { title: 'Export' });
    expect(html).toContain('<!DOCTYPE html>');
    expect(html).toContain('<title>Export</title>');
    expect(html).toContain('<h1>Demo title</h1>');
    expect(html).toContain('<p>First paragraph.</p>');
    expect(html).toContain('<ul>');
    expect(html).toContain('<li>One</li>');
    expect(html).toContain('<blockquote>Said so</blockquote>');
  });

  it('can emit a fragment without document shell', () => {
    const html = blocksToHtml([{ type: 'p', runs: [{ text: 'Hi' }] }], {
      document: false,
    });
    expect(html).toBe('<p>Hi</p>\n');
    expect(html).not.toContain('<!DOCTYPE');
  });

  it('can hide links and skip images', () => {
    const blocks: DocBlock[] = [
      { type: 'p', runs: [{ text: 'Go', href: 'https://example.com' }] },
      { type: 'img', runs: [], src: 'https://cdn.example/a.png', alt: 'pic' },
    ];
    const html = blocksToHtml(blocks, {
      hideLinks: true,
      includeImages: false,
      document: false,
    });
    expect(html).toContain('<p>Go</p>');
    expect(html).not.toContain('https://example.com');
    expect(html).not.toContain('<img');
  });
});
