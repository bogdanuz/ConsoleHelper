import { describe, expect, it } from 'vitest';
import { fillLineGaps } from '../../src/core/pdfReconcile';
import {
  composeReadingText,
  composeTablePages,
  lineKeepsMoreLetters,
  rowsFromScreenText,
  smartTableRows,
} from '../../src/core/pdfView';

describe('pdf view', () => {
  it('joins a title and the code written on the next line', () => {
    const glyphs = [
      { text: 'Budget', x: 10, y: 100, w: 50, h: 12 },
      { text: '100', x: 90, y: 100, w: 30, h: 12 },
      { text: 'ID-12', x: 10, y: 80, w: 40, h: 12 },
    ];
    expect(smartTableRows(glyphs)).toEqual([['Budget', 'ID-12', '100']]);
  });

  it('keeps file letters and only adds a picture word that was missing', () => {
    expect(fillLineGaps('Budget', 'Budqet 100')).toBe('Budget 100');
    expect(fillLineGaps('Budget', 'Budget')).toBe('Budget');
  });

  it('fills the field from the picture when the file has no letters', () => {
    expect(fillLineGaps('', 'Budget 100')).toBe('Budget 100');
    const pages = [
      {
        fileGlyphs: [],
        imageGlyphs: [
          { text: 'Budget', x: 10, y: 100, w: 40, h: 10 },
          { text: '100', x: 80, y: 100, w: 20, h: 10 },
        ],
      },
    ];
    expect(composeReadingText(pages)).toBe('Budget 100');
  });

  it('does not glue two pages with a coordinate shift', () => {
    const page = (word: string, y: number) => ({
      fileGlyphs: [{ text: word, x: 10, y, w: 40, h: 10 }],
      imageGlyphs: [] as { text: string; x: number; y: number; w: number; h: number }[],
    });
    expect(composeReadingText([page('Alpha', 100), page('Beta', 100)])).toBe(
      'Страница 1\nAlpha\n\nСтраница 2\nBeta',
    );
    expect(composeTablePages([page('Alpha', 100), page('Beta', 100)])).toEqual([
      ['Страница 1'],
      ['Alpha'],
      ['Страница 2'],
      ['Beta'],
    ]);
  });

  it('reads an edited field as rows, including a tab', () => {
    expect(rowsFromScreenText('Budget\t100\n\nNext')).toEqual([
      ['Budget', '100'],
      ['Next'],
    ]);
  });

  it('keeps a full picture line when separate words dropped letters', () => {
    expect(lineKeepsMoreLetters('Бюджет 100', ['Бюд', '100'])).toBe(true);
    expect(lineKeepsMoreLetters('Бюджет 100', ['Бюджет', '100'])).toBe(false);
  });
});
