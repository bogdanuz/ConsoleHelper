/**
 * Ensures embedded normalize in public tool stays aligned with core behavior.
 * @vitest-environment jsdom
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it } from 'vitest';
import { normalizeRows } from '../../src/core/normalizeRows';
import { pairLabelValues } from '../../src/core/pairLabelValues';
import type { Fragment } from '../../src/core/types';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('text-to-table embedded normalize', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    delete (window as unknown as { __tx?: unknown }).__tx;
  });

  it('exposes _test.normalizeRows matching core on fixture', () => {
    const code = readFileSync(join(root, 'public/tools/text-to-table.js'), 'utf8');
    // eslint-disable-next-line no-eval
    (0, eval)(code);
    const api = (
      window as unknown as {
        __tx: {
          _test: {
            normalizeRows: typeof normalizeRows;
            viewportCaptureBox: (view: {
              scrollX?: number;
              scrollY?: number;
              innerWidth?: number;
              innerHeight?: number;
            }) => { x1: number; y1: number; x2: number; y2: number };
          };
        };
      }
    ).__tx._test;
    expect(api?.normalizeRows).toBeTypeOf('function');
    expect(api.viewportCaptureBox({ scrollX: 0, scrollY: 40, innerWidth: 100, innerHeight: 50 })).toEqual({
      x1: 0,
      y1: 40,
      x2: 100,
      y2: 90,
    });

    const raw = [
      ['Sample catalog item Alpha', '12763,50', '1000', '0'],
      ['ID-1001-A', '', '', ''],
    ];
    const core = normalizeRows(raw).rows;
    const embedded = (api.normalizeRows as typeof normalizeRows)(raw).rows;
    expect(embedded).toEqual(core);
    (window as unknown as { __tx: { destroy: () => void } }).__tx.destroy();
  });

  it('puts the code next to the name and drops a banner inside the list', () => {
    const code = readFileSync(join(root, 'public/tools/text-to-table.js'), 'utf8');
    (0, eval)(code);
    const api = (
      window as unknown as {
        __tx: {
          _test: { repairCatalogBody: (rows: string[][]) => string[][] };
          destroy: () => void;
        };
      }
    ).__tx;
    const rows = [
      ['Group Alpha', 'AB1001-CD02', '10', '20', '0'],
      ['Group Beta', 'AB1002-CD03', '5', 'Qt 0', '4'],
      ['Label: AB9001-CD09 extra words', '', '', '', ''],
      ['', '', '', 'Note', ''],
      ['Group Gamma', '', '', 'AB1003-CD04', '1', '2', '3'],
      ['Direction One AB1006-CD06', '', '3', '4', '5'],
      ['Group Delta', 'AB1004-CD05', '8', '9', '7.2e+34'],
    ];
    expect(api._test.repairCatalogBody(rows)).toEqual([
      ['Group Alpha', 'AB1001-CD02', '10', '20', '0', '', ''],
      ['Group Beta', 'AB1002-CD03', '5', '0', '4', '', ''],
      ['Group Gamma', 'AB1003-CD04', '', '', '1', '2', '3'],
      ['Direction One', 'AB1006-CD06', '3', '4', '5', '', ''],
      ['Group Delta', 'AB1004-CD05', '8', '9', '', '', ''],
    ]);
    api.destroy();
  });

  it('ships smart toggle label in source', () => {
    const code = readFileSync(join(root, 'public/tools/text-to-table.js'), 'utf8');
    expect(code).toContain('Как на странице');
    expect(code).toContain('applyCaptureModes');
    expect(code).toContain("pos === 'sticky'");
    expect(code).toContain("pos === 'fixed'");
    expect(code).toContain('ch-capture-prefs');
    expect(code).toContain('ch-ext-storage');
    expect(code).toContain('hydrateCapturePrefsFromExt');
    expect(code).toContain('classicSpatial');
    expect(code).toContain('data-ch-capture-images');
    expect(code).toContain('Картинки вкл');
    expect(code).toContain('attachPhotoColumn');
    expect(code).toContain('mergeCaptureRows');
    expect(code).toContain('data-ch-top-up');
    expect(code).toContain('Дособрать с страницы');
    expect(code).toContain('data-ch-excel-pics');
    expect(code).toContain('Excel с картинками');
    expect(code).toContain('data-ch-table-word');
    expect(code).toContain('Скачать Word');
    expect(code).toContain('ensureDocxLib');
    expect(code).toContain('gridToDocTable');
    expect(code).toContain('detectVirtualList');
    expect(code).toContain('data-ch-virtual-warn');
    expect(code).toContain('detectCaptureScope');
    expect(code).toContain('data-ch-capture-scope');
    expect(code).toContain('rowsFromTableWithSpans');
    expect(code).toContain('extractStockColumn');
    expect(code).toContain('dropStickyHeaderDupes');
    expect(code).toContain('Цены как числа');
    expect(code).toContain('data-ch-capture-scroll');
    expect(code).toContain('Только видимое');
    expect(code).toContain('Запомнили прокрутку');
    expect(code).toContain('viewportCaptureBox');
  });


  it('embeds mergeCaptureRows for lazy SPA lists', () => {
    const code = readFileSync(join(root, 'public/tools/text-to-table.js'), 'utf8');
    (0, eval)(code);
    const api = (
      window as unknown as {
        __tx: {
          destroy: () => void;
          _test: {
            mergeCaptureRows: (
              base: string[][],
              incoming: string[][],
            ) => { rows: string[][]; added: number };
          };
        };
      }
    ).__tx;
    const merged = api._test.mergeCaptureRows(
      [
        ['Name', 'Price'],
        ['Alpha', '10'],
      ],
      [
        ['Name', 'Price'],
        ['Alpha', '10'],
        ['Beta', '20'],
      ],
    );
    expect(merged.added).toBe(1);
    expect(merged.rows.map((r) => r[0])).toEqual(['Name', 'Alpha', 'Beta']);
    api.destroy();
  });

  it('embeds photo helpers that match a product row', () => {
    document.body.innerHTML =
      '<table><tr>' +
      '<td><img src="https://cdn.example/cover.jpg" width="240" height="180">Alpha</td>' +
      '<td>10</td>' +
      '</tr></table>';
    const code = readFileSync(join(root, 'public/tools/text-to-table.js'), 'utf8');
    (0, eval)(code);
    const api = (
      window as unknown as {
        __tx: {
          destroy: () => void;
          _test: {
            pickBestImageIn: (root: Element) => string | null;
            attachPhotoColumn: (
              rows: string[][],
              photos: (string | null)[],
              sourceLen: number,
            ) => string[][];
            isMeaningfulTableImage: (src: string, w?: number, h?: number) => boolean;
          };
        };
      }
    ).__tx;
    const src = api._test.pickBestImageIn(document.querySelector('tr')!);
    expect(src).toContain('cover.jpg');
    expect(api._test.isMeaningfulTableImage(src!, 240, 180)).toBe(true);
    const withPhotos = api._test.attachPhotoColumn(
      [
        ['Название', 'Цена'],
        ['Alpha', '10'],
      ],
      [null, src],
      2,
    );
    expect(withPhotos[0]?.[0]).toBe('Фото');
    expect(withPhotos[1]?.[0]).toBe(src);
    api.destroy();
  });

  it('embedded pairLabelValues matches core on a card fixture', () => {
    const code = readFileSync(join(root, 'public/tools/text-to-table.js'), 'utf8');
    (0, eval)(code);
    const api = (
      window as unknown as {
        __tx: { _test: { pairLabelValues: typeof pairLabelValues }; destroy: () => void };
      }
    ).__tx;
    const frags: Fragment[] = [
      { t: 'Budget', x1: 10, x2: 90, y: 40, h: 14 },
      { t: '966', x1: 10, x2: 40, y: 62, h: 14 },
      { t: '256,54', x1: 44, x2: 90, y: 62, h: 14 },
      { t: 'CAPEX', x1: 10, x2: 50, y: 90, h: 14 },
      { t: '858', x1: 10, x2: 40, y: 112, h: 14 },
      { t: '474', x1: 44, x2: 70, y: 112, h: 14 },
      { t: 'OPEX', x1: 100, x2: 150, y: 90, h: 14 },
      { t: '107', x1: 100, x2: 130, y: 112, h: 14 },
      { t: '782', x1: 134, x2: 170, y: 112, h: 14 },
    ];
    expect(api._test.pairLabelValues(frags, 8).rows).toEqual(pairLabelValues(frags, 8).rows);
    api.destroy();
  });
});
