/**
 * @vitest-environment jsdom
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildGrid } from '../../src/core/buildGrid';
import { normalizeRows } from '../../src/core/normalizeRows';
import { parseRuNumber } from '../../src/core/parseRuNumber';
import type { Fragment } from '../../src/core/types';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

function frag(t: string, x1: number, x2: number, y = 10): Fragment {
  return { t, x1, x2, y, h: 14 };
}

describe('split numbers stay one amount', () => {
  it('glues a close thousands piece and a decimal tail', () => {
    const grid = buildGrid([frag('12', 0, 16), frag('763,50', 18, 80)], 6, 14);
    const cell = grid.flat().find((value) => value.includes('763')) || '';
    expect(cell).toBe('12763,50');
    expect(parseRuNumber(cell)).toBe(12763.5);
  });

  it('keeps a distant second amount in another column', () => {
    const grid = buildGrid([frag('12', 0, 20), frag('763,50', 140, 200)], 6, 14);
    expect(grid[0]!.filter(Boolean)).toEqual(['12', '763,50']);
  });

  it('still parses the old Russian amount', () => {
    expect(parseRuNumber('12 763,50')).toBe(12763.5);
  });
});

describe('smart rows gain only new short codes', () => {
  it('merges a short code the old patterns miss', () => {
    const { rows, meta } = normalizeRows([
      ['Sample catalog item', '100'],
      ['к7', ''],
    ]);
    expect(meta.merged).toBe(1);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toContain('к7');
    expect(rows[0]![0]).toBe('Sample catalog item');
  });

  it('still merges the old id line into its own column', () => {
    const { rows } = normalizeRows([
      ['Sample catalog item Alpha', '12763,50', '1000', '0'],
      ['ID-1001-A', '', '', ''],
    ]);
    expect(rows[0]![0]).toBe('Sample catalog item Alpha');
    expect(rows[0]![1]).toBe('ID-1001-A');
  });
});

describe('table editor controls', () => {
  afterEach(() => {
    (window as unknown as { __tx?: { destroy: () => void } }).__tx?.destroy?.();
    (window as unknown as { __tp?: { destroy: () => void } }).__tp?.destroy?.();
    document.body.innerHTML = '';
  });

  it('hides the label button until that layout exists and can go back', () => {
    const code = readFileSync(join(root, 'public/tools/text-to-table.js'), 'utf8');
    (0, eval)(code);
    const label = [...document.querySelectorAll('button')].find((node) => node.textContent === 'Название над суммой');
    expect(label?.style.display).toBe('none');
    const back = [...document.querySelectorAll('button')].find((node) => node.textContent === 'Назад');
    expect(back).toBeTruthy();
    const editor = document.querySelector('.ch-panel-studio') as HTMLElement;
    expect(editor).toBeTruthy();
    expect(editor.contains(back!)).toBe(true);
    editor.style.display = 'flex';
    back?.click();
    expect(editor.style.display).toBe('none');
    expect((window as unknown as { __tx?: unknown }).__tx).toBeTruthy();
    const editorButtons = [...editor.querySelectorAll('button')];
    expect(editorButtons.some((node) => node.textContent === 'Закрыть')).toBe(false);
    expect(editorButtons.some((node) => node.textContent === 'Скачать Excel')).toBe(true);
    expect(editorButtons.some((node) => node.textContent === 'Скачать CSV')).toBe(true);
  });

  it('does not offer title-above-sum on found tables', () => {
    const code = readFileSync(join(root, 'public/tools/dom-tables.js'), 'utf8');
    expect(code).not.toContain('Название над суммой');
    expect(code).toContain('Назад');
    expect(code).toContain('Умная вёрстка');
    expect(code).toContain('Открыть');
    expect(code).not.toContain('✎');
  });

  it('keeps the first column gap until the person asks to move it', () => {
    const code = readFileSync(join(root, 'public/tools/text-to-table.js'), 'utf8');
    expect(code).not.toContain('Слов:');
    (0, eval)(code);
    const values = () =>
      [...document.querySelectorAll<HTMLInputElement>('input[type=number]')].map((node) => node.value);
    expect(values()).toEqual(['6', '14']);
    const closer = [...document.querySelectorAll('button')].find((node) => node.textContent === 'Столбцы ближе');
    closer?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(values()).toEqual(['6', '10']);
    expect([...document.querySelectorAll('button')].some((node) => node.textContent === 'Как на странице')).toBe(
      true,
    );
  });

  it('stops listening to the mouse after Close', () => {
    const added = vi.spyOn(window, 'addEventListener');
    const removed = vi.spyOn(window, 'removeEventListener');
    const code = readFileSync(join(root, 'public/tools/text-to-table.js'), 'utf8');
    (0, eval)(code);
    const moves = added.mock.calls.filter(([type]) => type === 'mousemove').map(([, fn]) => fn);
    (window as unknown as { __tx: { destroy: () => void } }).__tx.destroy();
    const freed = removed.mock.calls.filter(([type]) => type === 'mousemove').map(([, fn]) => fn);
    expect(moves.length).toBeGreaterThan(0);
    moves.forEach((fn) => expect(freed).toContain(fn));
    added.mockRestore();
    removed.mockRestore();
  });
});

describe('menu load failure', () => {
  afterEach(() => {
    (window as unknown as { __ch_menu_cleanup?: () => void }).__ch_menu_cleanup?.();
    document.getElementById('__ch_fetch_fail')?.remove();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('shows a copy button instead of a system alert', async () => {
    const alertSpy = vi.fn();
    vi.stubGlobal('alert', alertSpy);
    const tools = JSON.parse(readFileSync(join(root, 'public/tools.json'), 'utf8'));
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const u = String(url);
        if (u.includes('tools.json')) {
          return { ok: true, json: async () => tools, text: async () => '' } as Response;
        }
        if (u.includes('fat-bookmarklet.txt')) {
          return { ok: true, text: async () => 'javascript:void(0)' } as Response;
        }
        return { ok: false, status: 403, text: async () => '', json: async () => [] } as Response;
      }),
    );
    const copied: string[] = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text: string) => { copied.push(text); } },
    });
    (window as unknown as { __CH_BASE__: string }).__CH_BASE__ = 'https://example.com/ConsoleHelper/tools/';
    const code = readFileSync(join(root, 'public/tools/launcher.js'), 'utf8');
    await (0, eval)(code);
    await vi.waitFor(() => expect(document.querySelector('[data-ch="1"]')).toBeTruthy());
    const tool = document.querySelector('[data-ch-capture="page"]') as HTMLButtonElement;
    tool.click();
    await vi.waitFor(() => expect(document.querySelector('[data-ch-fetch-fail]')).toBeTruthy());
    expect(alertSpy).not.toHaveBeenCalled();
    const copy = [...document.querySelectorAll<HTMLButtonElement>('button')].find(
      (node) => node.textContent === 'Скопировать полную закладку',
    );
    copy?.click();
    await vi.waitFor(() => expect(copied[0]).toBe('javascript:void(0)'));
    expect(document.documentElement.textContent).toContain('Скриншот из полной закладки не откроется');
  });

  it('shows the same card when the tool list never arrives', async () => {
    const alertSpy = vi.fn();
    vi.stubGlobal('alert', alertSpy);
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 403, text: async () => '', json: async () => [] }) as Response),
    );
    (window as unknown as { __CH_BASE__: string }).__CH_BASE__ = 'https://example.com/ConsoleHelper/tools/';
    const code = readFileSync(join(root, 'public/tools/launcher.js'), 'utf8');
    await (0, eval)(code);
    await vi.waitFor(() => expect(document.querySelector('[data-ch-fetch-fail]')).toBeTruthy());
    expect(alertSpy).not.toHaveBeenCalled();
    expect(document.querySelector('[data-ch-fetch-fail]')?.textContent).toContain('список инструментов не пришёл');
  });
});
