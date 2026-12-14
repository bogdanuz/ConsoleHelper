import { describe, expect, it } from 'vitest';
import { excelFileName, excelStamp, safeDownloadName } from '../../src/core/excelFileName';

describe('excelFileName', () => {
  it('strips forbidden characters and shortens', () => {
    expect(safeDownloadName('Отчёт: Q1/2026?', 'таблица')).toBe('Отчёт Q1 2026');
    expect(safeDownloadName('   ', 'таблица')).toBe('таблица');
    expect(safeDownloadName('a'.repeat(100)).length).toBe(60);
  });

  it('builds a local stamp and full download name', () => {
    const when = new Date(2026, 11, 13, 18, 14, 0);
    expect(excelStamp(when)).toBe('20261213-1814');
    expect(excelFileName('Демо таблица', { when, ext: 'xlsx' })).toBe(
      'Демо таблица_20261213-1814.xlsx',
    );
    expect(excelFileName('', { when, fallback: 'таблица', ext: 'xls' })).toBe(
      'таблица_20261213-1814.xls',
    );
  });
});
