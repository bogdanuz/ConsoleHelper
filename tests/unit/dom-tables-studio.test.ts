/**
 * @vitest-environment jsdom
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { normalizeRows } from '../../src/core/normalizeRows';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('dom-tables → studio', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    delete (window as unknown as { __tp?: unknown }).__tp;
    delete (window as unknown as { __CH_Studio?: unknown }).__CH_Studio;
  });

  it('ships studio load + smart toggle', () => {
    const code = readFileSync(join(root, 'public/tools/dom-tables.js'), 'utf8');
    expect(code).toContain('table-studio.js');
    expect(code).toContain('__CH_Studio');
    expect(code).toContain('Умная вёрстка');
    expect(code).toContain('Открыть в редакторе');
  });

  it('embedded normalize matches core on id variants', () => {
    const code = readFileSync(join(root, 'public/tools/dom-tables.js'), 'utf8');
    (0, eval)(code);
    const api = (
      window as unknown as {
        __tp: { _test: { normalizeRows: typeof normalizeRows }; destroy: () => void };
      }
    ).__tp;
    const raw = [
      ['Sample catalog item Alpha', '100', '0'],
      ['a1b2c3d4-e5f6-7890-abcd-ef1234567890', '', ''],
    ];
    expect(api._test.normalizeRows(raw).rows).toEqual(normalizeRows(raw).rows);
    api.destroy();
  });

  it('opens the editor when the Open frame is clicked', async () => {
    const code = readFileSync(join(root, 'public/tools/dom-tables.js'), 'utf8');
    const studio = readFileSync(join(root, 'public/tools/table-studio.js'), 'utf8');
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, text: async () => studio }) as Response),
    );
    const rect = (): DOMRect =>
      DOMRect.fromRect({ x: 10, y: 10, width: 240, height: 80 });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(rect);
    document.body.innerHTML =
      '<table><tr><td>Name</td><td>Qty</td></tr><tr><td>Sample</td><td>2</td></tr></table>';
    (0, eval)(code);
    const open = document.querySelector('[data-ch-open-table]') as HTMLButtonElement;
    expect(open).toBeTruthy();
    open.click();
    const editor = document.querySelector('.ch-panel-studio') as HTMLElement;
    expect(editor?.style.display).toBe('flex');
    expect(editor.textContent || '').toMatch(/Скачать Excel/);
    (window as unknown as { __tp: { destroy: () => void } }).__tp.destroy();
    vi.restoreAllMocks();
  });

  it('lays a column board as a name plus one cell per card', () => {
    const code = readFileSync(join(root, 'public/tools/dom-tables.js'), 'utf8');
    const rectOf = (el: Element) => {
      const raw = (el as HTMLElement).dataset?.rect || '0,0,0,0';
      const [x, y, width, height] = raw.split(',').map(Number);
      return DOMRect.fromRect({ x, y, width, height });
    };
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return rectOf(this);
    });
    document.body.innerHTML = `
      <div id="board">
        <div data-rect="0,0,140,28">Direction</div>
        <div data-rect="150,0,180,28">Period 1</div>
        <div data-rect="340,0,180,28">Period 2</div>
        <div data-rect="530,0,180,28">Period 3</div>
        <div data-rect="720,0,180,28">Period 4</div>
        <div data-rect="0,40,140,24">Group Alpha</div>
        <div data-rect="150,40,180,70">Alpha task one for the first period</div>
        <div data-rect="150,120,180,70">Alpha task two for the first period</div>
        <div data-rect="340,40,180,70">Alpha task for the second period</div>
        <div data-rect="720,40,180,70">Alpha task for the fourth period</div>
        <div data-rect="0,210,140,24">Group Beta</div>
        <div data-rect="340,210,180,70">Beta task for the second period</div>
      </div>`;
    (0, eval)(code);
    const api = (window as unknown as { __tp: { _test: { fromLaneBoard: (el: Element) => string[][] | null }; destroy: () => void } }).__tp;
    const rows = api._test.fromLaneBoard(document.getElementById('board')!)!;
    expect(rows[0]).toEqual(['Direction', 'Period 1', 'Period 2', 'Period 3', 'Period 4']);
    expect(rows[1]?.[0]).toBe('Group Alpha');
    expect(rows[1]?.[1]).toBe('Alpha task one for the first period');
    expect(rows[1]?.[2]).toBe('Alpha task for the second period');
    expect(rows[1]?.[4]).toBe('Alpha task for the fourth period');
    expect(rows[2]?.[0]).toBe('');
    expect(rows[2]?.[1]).toBe('Alpha task two for the first period');
    expect(rows[3]?.[0]).toBe('Group Beta');
    expect(rows[3]?.[2]).toBe('Beta task for the second period');
    api.destroy();
    vi.restoreAllMocks();
  });
});
