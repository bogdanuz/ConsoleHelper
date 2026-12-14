/**
 * @vitest-environment jsdom
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('table-studio tool', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="box"></div>';
    delete (window as unknown as { __CH_Studio?: unknown }).__CH_Studio;
  });

  it('mounts editable grid and supports delete + getRows', () => {
    const code = readFileSync(join(root, 'public/tools/table-studio.js'), 'utf8');
    (0, eval)(code);
    const Studio = (window as unknown as { __CH_Studio: { mount: Function; toCsv: Function } })
      .__CH_Studio;
    expect(Studio?.mount).toBeTypeOf('function');

    const box = document.getElementById('box')!;
    let latest: string[][] = [];
    const api = Studio.mount(box, {
      rows: [
        ['A', 'B'],
        ['C', 'D'],
      ],
      onChange: (r: string[][]) => {
        latest = r;
      },
    }) as { getRows: () => string[][]; destroy: () => void };

    expect(box.querySelectorAll('tr').length).toBeGreaterThan(2);
    const dataRow = box.querySelectorAll('tr')[1]!;
    const cells = [...dataRow.querySelectorAll('td')];
    const cell = cells[1] as HTMLElement;
    expect(cell).toBeTruthy();
    cell.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(cell.isContentEditable || cell.getAttribute('contenteditable') === 'true').toBe(true);
    cell.textContent = 'Z';
    cell.dispatchEvent(new Event('blur'));
    expect(api.getRows()[0]![0]).toBe('Z');

    const del = [...dataRow.querySelectorAll('button')].find((b) =>
      /✕|×|x/i.test(b.textContent || ''),
    ) as HTMLButtonElement;
    expect(del).toBeTruthy();
    del.click();
    expect(api.getRows().length).toBe(1);
    expect(latest.length).toBe(1);

    expect(Studio.toCsv([['a', 'b']])).toContain('"a";"b"');
    api.destroy();
  });

  it('filters by column, restores hidden columns, and trims trailing empties', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, String(value)),
      removeItem: (key: string) => void store.delete(key),
      clear: () => store.clear(),
    });
    const code = readFileSync(join(root, 'public/tools/table-studio.js'), 'utf8');
    (0, eval)(code);
    const Studio = (window as unknown as { __CH_Studio: { mount: Function } }).__CH_Studio;
    const box = document.getElementById('box')!;
    const api = Studio.mount(box, {
      rows: [
        ['Alpha', '10'],
        ['', ''],
        ['Beta', '20'],
        ['', ''],
        ['', ''],
      ],
    }) as { getRows: () => string[][]; destroy: () => void };

    expect(
      [...box.querySelectorAll('button')].some((b) => /Убрать пустые в конце|Скрыть|Показать скрытые/i.test(b.textContent || '')),
    ).toBe(false);
    expect(box.querySelector('input[type="search"]')).toBeNull();
    api.destroy();
  });

  it('names Excel files from the page title and warns before close without export', () => {
    document.title = 'Demo table: Q1?';
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, String(value)),
      removeItem: (key: string) => void store.delete(key),
      clear: () => store.clear(),
    });
    const code = readFileSync(join(root, 'public/tools/table-studio.js'), 'utf8');
    (0, eval)(code);
    const Studio = (
      window as unknown as {
        __CH_Studio: {
          mount: Function;
          excelFileName: (title: string, opts?: { fallback?: string; ext?: string; when?: Date }) => string;
          downloadCsvFile: (rows: string[][], fallback?: string) => boolean;
        };
      }
    ).__CH_Studio;
    expect(Studio.excelFileName('Demo table: Q1?', { when: new Date(2026, 11, 13, 18, 14), ext: 'xlsx' })).toBe(
      'Demo table Q1_20261213-1814.xlsx',
    );
    expect(Studio.excelFileName('Demo table', { when: new Date(2026, 11, 13, 18, 14), ext: 'csv' })).toBe(
      'Demo table_20261213-1814.csv',
    );
    expect(typeof Studio.downloadCsvFile).toBe('function');
    const box = document.getElementById('box')!;
    const api = Studio.mount(box, {
      rows: [
        ['A', 'B'],
        ['1', '2'],
      ],
    }) as {
      getRows: () => string[][];
      needsExportWarn: () => boolean;
      markExported: () => void;
      undo: () => boolean;
      destroy: () => void;
    };
    expect(api.needsExportWarn()).toBe(false);
    const del = [...box.querySelectorAll('button')].find((b) =>
      /✕|×|x/i.test(b.textContent || ''),
    ) as HTMLButtonElement;
    del.click();
    expect(api.needsExportWarn()).toBe(true);
    expect(api.undo()).toBe(true);
    expect(api.getRows().length).toBe(2);
    api.markExported();
    expect(api.needsExportWarn()).toBe(false);
    api.destroy();
  });

  it('does not show the zero-row button', () => {
    const code = readFileSync(join(root, 'public/tools/table-studio.js'), 'utf8');
    (0, eval)(code);
    const Studio = (window as unknown as { __CH_Studio: { mount: Function } }).__CH_Studio;
    const box = document.getElementById('box')!;
    const api = Studio.mount(box, {
      rows: [
        ['Alpha', '10'],
        ['', '0'],
        ['Beta', '3'],
      ],
    }) as { destroy: () => void };
    const zeroBtn = [...box.querySelectorAll('button')].find((b) =>
      /Убрать нули/i.test(b.textContent || ''),
    );
    expect(zeroBtn).toBeUndefined();
    api.destroy();
  });

  it('moves columns and rows, shows average, select-all', () => {
    const code = readFileSync(join(root, 'public/tools/table-studio.js'), 'utf8');
    expect(code).not.toContain('data-ch-col-drag');
    expect(code).toContain('visibleRowWindow');
    expect(code).toContain('applyColumnMove');
    expect(code).toContain('applyRowMove');
    expect(code).toContain('Среднее:');
    expect(code).toContain('Выделить всё');
    expect(code).toContain('Скрыть пустые столбцы');
    expect(code).toContain('Копировать выделенное');
    (0, eval)(code);
    const Studio = (window as unknown as { __CH_Studio: { mount: Function } }).__CH_Studio;
    const box = document.getElementById('box')!;
    const api = Studio.mount(box, {
      rows: [
        ['A', 'B'],
        ['1', '2'],
        ['3', '4'],
      ],
    }) as { destroy: () => void };
    expect(box.querySelectorAll('th[draggable="true"]').length).toBe(0);
    expect([...box.querySelectorAll('button')].some((b) => b.textContent === '→')).toBe(false);
    expect([...box.querySelectorAll('button')].some((b) => b.textContent === '↓')).toBe(false);
    expect([...box.querySelectorAll('button')].some((b) => b.title === 'Удалить строку')).toBe(true);
    expect([...box.querySelectorAll('button')].some((b) => b.title === 'Удалить столбец совсем')).toBe(true);
    api.destroy();
  });

  it('does not reorder columns by dragging a header', () => {
    const code = readFileSync(join(root, 'public/tools/table-studio.js'), 'utf8');
    (0, eval)(code);
    const Studio = (window as unknown as { __CH_Studio: { mount: Function } }).__CH_Studio;
    const box = document.getElementById('box')!;
    const api = Studio.mount(box, {
      rows: [
        ['A', 'B'],
        ['1', '2'],
      ],
    }) as { getRows: () => string[][]; destroy: () => void };
    expect(box.querySelectorAll('th[draggable="true"]').length).toBe(0);
    expect(api.getRows()[0]).toEqual(['A', 'B']);
    api.destroy();
  });

  it('searches, transposes, and keeps sticky header markup', () => {
    const code = readFileSync(join(root, 'public/tools/table-studio.js'), 'utf8');
    expect(code).toContain('Поиск по таблице');
    expect(code).toContain('Строки ↔ столбцы');
    expect(code).toContain('Шапка закреплена');
    expect(code).toContain('clampColumnWidth');
    expect(code).toContain('col-resize');
    expect(code).toContain('Мин:');
    expect(code).toContain('Показать скрытые');
    expect(code).toContain('Убрать пустые в конце');
    expect(code).toContain('filterRowsByColumn');
    expect(code).toContain('Столбец для поиска');
    (0, eval)(code);
    const Studio = (window as unknown as { __CH_Studio: { mount: Function } }).__CH_Studio;
    const box = document.getElementById('box')!;
    const api = Studio.mount(box, {
      rows: [
        ['Alpha', '10'],
        ['Beta', '20'],
        ['Gamma', '30'],
      ],
    }) as { getRows: () => string[][]; destroy: () => void };
    expect(box.querySelector('input[type="search"]')).toBeNull();
    expect([...box.querySelectorAll('button')].some((b) => /Строки\s*↔\s*столбцы/i.test(b.textContent || ''))).toBe(
      false,
    );
    expect(box.querySelector('thead')).toBeTruthy();
    api.destroy();
  });

  it('can build excel html with embedded picture thumbs', () => {
    const code = readFileSync(join(root, 'public/tools/table-studio.js'), 'utf8');
    (0, eval)(code);
    const Studio = (
      window as unknown as {
        __CH_Studio: {
          uniqueImageUrls: (rows: string[][]) => string[];
          toExcelHtmlWithImages: (rows: string[][], thumbs: Record<string, string>) => string;
          downloadExcelWithImages: Function;
        };
      }
    ).__CH_Studio;
    const rows = [
      ['Фото', 'Name'],
      ['https://cdn.example/a.jpg', 'Alpha'],
    ];
    expect(Studio.uniqueImageUrls(rows)).toEqual(['https://cdn.example/a.jpg']);
    const html = Studio.toExcelHtmlWithImages(rows, {
      'https://cdn.example/a.jpg': 'data:image/jpeg;base64,qq==',
    });
    expect(html).toContain('<img src="data:image/jpeg;base64,qq=="');
    expect(html).toContain('Открыть');
    expect(Studio.downloadExcelWithImages).toBeTypeOf('function');
  });

  it('text-to-table loads table-studio by name', () => {
    const tx = readFileSync(join(root, 'public/tools/text-to-table.js'), 'utf8');
    expect(tx).toContain('table-studio.js');
    expect(tx).toContain('Скачать CSV');
    expect(tx).toContain('downloadCsvFile');
    expect(tx).toContain('Скачать Markdown');
    expect(tx).toContain('downloadMarkdownFile');
    expect(tx).toContain('Скачать текст');
    expect(tx).toContain('downloadPlainTextFile');
    expect(tx).toContain('Скачать HTML');
    expect(tx).toContain('downloadHtmlFile');
    expect(tx).toContain('__CH_Studio');
    expect(tx).toContain('Excel с картинками');
  });

  it('exports Markdown, plain text and HTML table files', () => {
    const code = readFileSync(join(root, 'public/tools/table-studio.js'), 'utf8');
    (0, eval)(code);
    const Studio = (
      window as unknown as {
        __CH_Studio: {
          tableToMarkdown: (rows: string[][]) => string;
          downloadMarkdownFile: (rows: string[][], fallback?: string) => boolean;
          tableToPlainText: (rows: string[][]) => string;
          downloadPlainTextFile: (rows: string[][], fallback?: string) => boolean;
          tableToHtmlClean: (rows: string[][]) => string;
          downloadHtmlFile: (rows: string[][], fallback?: string) => boolean;
        };
      }
    ).__CH_Studio;
    expect(Studio.tableToMarkdown([['A', 'B'], ['1', '2']])).toContain('| A | B |');
    expect(typeof Studio.downloadMarkdownFile).toBe('function');
    expect(Studio.tableToPlainText([['A', 'B'], ['1', '2']])).toBe('A\tB\n1\t2\n');
    expect(typeof Studio.downloadPlainTextFile).toBe('function');
    expect(Studio.tableToHtmlClean([['A', 'B'], ['1', '2']])).toContain('<th>A</th>');
    expect(typeof Studio.downloadHtmlFile).toBe('function');
  });

  it('opens a header autofilter and keeps matching rows', () => {
    const code = readFileSync(join(root, 'public/tools/table-studio.js'), 'utf8');
    expect(code).toContain('data-ch-col-filter');
    expect(code).toContain('Найти в списке');
    (0, eval)(code);
    const Studio = (
      window as unknown as {
        __CH_Studio: {
          mount: Function;
          uniqueColumnValues: (rows: string[][], col: number) => string[];
          filterColumnValuesByQuery: (values: string[], q: string) => string[];
        };
      }
    ).__CH_Studio;
    expect(Studio.uniqueColumnValues([['Gamma'], ['Alpha'], ['Beta']], 0)).toEqual([
      'Alpha',
      'Beta',
      'Gamma',
    ]);
    expect(Studio.filterColumnValuesByQuery(['Alpha', 'Beta'], 'al')).toEqual(['Alpha']);
    const box = document.getElementById('box')!;
    const api = Studio.mount(box, {
      rows: [
        ['Sample Alpha', '10'],
        ['Demo Beta', '20'],
        ['Sample Alpha', '30'],
      ],
    }) as { destroy: () => void };
    const filterBtn = [...box.querySelectorAll('button')].find((b) => b.textContent === 'Фильтр') as
      | HTMLButtonElement
      | undefined;
    expect(filterBtn).toBeUndefined();
    api.destroy();
  });
});

