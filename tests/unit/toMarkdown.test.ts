import { describe, expect, it } from 'vitest';
import {
  blocksToMarkdown,
  escapeMarkdownCell,
  runsToMarkdown,
  tableToMarkdown,
} from '../../src/core/toMarkdown';
import type { DocBlock } from '../../src/core/textDoc';

describe('toMarkdown', () => {
  it('builds a Markdown table with escaped pipes', () => {
    const md = tableToMarkdown([
      ['Название', 'Цена'],
      ['Sample | item', '100'],
      ['ID-1001', '200'],
    ]);
    expect(md).toContain('| Название | Цена |');
    expect(md).toContain('| --- | --- |');
    expect(md).toContain('Sample \\| item');
    expect(md).toContain('| ID-1001 | 200 |');
  });

  it('renders runs with bold and links', () => {
    expect(
      runsToMarkdown([
        { text: 'Hello', bold: true },
        { text: ' ' },
        { text: 'world', href: 'https://example.com/a' },
      ]),
    ).toBe('**Hello** [world](https://example.com/a)');
    expect(escapeMarkdownCell('a|b\nc')).toBe('a\\|b c');
  });

  it('turns article blocks into Markdown', () => {
    const blocks: DocBlock[] = [
      { type: 'h1', runs: [{ text: 'Demo title' }] },
      { type: 'p', runs: [{ text: 'First paragraph.' }] },
      { type: 'li', runs: [{ text: 'One' }], ordered: false, depth: 0 },
      { type: 'li', runs: [{ text: 'Two' }], ordered: false, depth: 0 },
      { type: 'quote', runs: [{ text: 'Said so' }] },
      {
        type: 'table',
        runs: [],
        rows: [
          [{ runs: [{ text: 'A' }] }, { runs: [{ text: 'B' }] }],
          [{ runs: [{ text: '1' }] }, { runs: [{ text: '2' }] }],
        ],
      },
    ];
    const md = blocksToMarkdown(blocks, { title: 'Export' });
    expect(md).toMatch(/^# Export\n/);
    expect(md).toContain('# Demo title');
    expect(md).toContain('First paragraph.');
    expect(md).toContain('- One');
    expect(md).toContain('> Said so');
    expect(md).toContain('| A | B |');
  });

  it('can hide links and skip images', () => {
    const blocks: DocBlock[] = [
      { type: 'p', runs: [{ text: 'Go', href: 'https://example.com' }] },
      { type: 'img', runs: [], src: 'https://cdn.example/a.png', alt: 'pic' },
    ];
    const md = blocksToMarkdown(blocks, { hideLinks: true, includeImages: false });
    expect(md).toContain('Go');
    expect(md).not.toContain('https://example.com');
    expect(md).not.toContain('![');
  });
});
