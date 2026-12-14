import { describe, expect, it } from 'vitest';
import {
  blocksToPlainText,
  runsToPlainText,
  tableToPlainText,
} from '../../src/core/toPlainText';
import type { DocBlock } from '../../src/core/textDoc';

describe('toPlainText', () => {
  it('builds tab-separated table text', () => {
    const txt = tableToPlainText([
      ['Название', 'Цена'],
      ['Sample item', '100'],
      ['ID-1001', '200'],
    ]);
    expect(txt).toBe('Название\tЦена\nSample item\t100\nID-1001\t200\n');
  });

  it('puts link URLs in parentheses unless hidden', () => {
    expect(
      runsToPlainText([{ text: 'Go', href: 'https://example.com/a' }]),
    ).toBe('Go (https://example.com/a)');
    expect(
      runsToPlainText([{ text: 'Go', href: 'https://example.com/a' }], { hideLinks: true }),
    ).toBe('Go');
  });

  it('turns article blocks into plain text', () => {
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
    const txt = blocksToPlainText(blocks, { title: 'Export' });
    expect(txt).toMatch(/^Export\n/);
    expect(txt).toContain('Demo title');
    expect(txt).toContain('First paragraph.');
    expect(txt).toContain('• One');
    expect(txt).toContain('« Said so');
    expect(txt).toContain('A\tB');
    expect(txt).not.toContain('**');
    expect(txt).not.toContain('| ---');
  });

  it('can skip images', () => {
    const blocks: DocBlock[] = [
      { type: 'img', runs: [], src: 'https://cdn.example/a.png', alt: 'pic' },
    ];
    expect(blocksToPlainText(blocks, { includeImages: false }).trim()).toBe('');
    expect(blocksToPlainText(blocks)).toContain('[pic] https://cdn.example/a.png');
  });
});
