/**
 * @vitest-environment jsdom
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { compareShellVersion } from '../../src/core/shellVersion';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const toolsJson = JSON.parse(readFileSync(join(root, 'public/tools.json'), 'utf8')) as {
  id: string;
  file: string;
  name: string;
}[];

describe('launcher / tools smoke', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
    (window as unknown as { __ch_menu_cleanup?: () => void }).__ch_menu_cleanup?.();
    delete (window as unknown as { __ch_menu?: HTMLElement }).__ch_menu;
    delete (window as unknown as { __CH_BASE__?: string }).__CH_BASE__;
    delete (window as unknown as { __ch_hotkeyBound?: boolean }).__ch_hotkeyBound;
    delete (window as unknown as { __CH_EXT__?: boolean }).__CH_EXT__;
    delete (window as unknown as { __CH_BUNDLE__?: unknown }).__CH_BUNDLE__;
    delete (window as unknown as { __CH_VERSION__?: string }).__CH_VERSION__;
    delete (window as unknown as { __CH_EXT_VERSION__?: string }).__CH_EXT_VERSION__;
    try {
      localStorage.removeItem('ch-fat-update-dismiss');
      localStorage.removeItem('ch-shell-update-dismiss');
    } catch {
      /* ignore */
    }
  });

  afterEach(() => {
    (window as unknown as { __ch_menu_cleanup?: () => void }).__ch_menu_cleanup?.();
    (window as unknown as { __ch_menu?: HTMLElement }).__ch_menu?.remove();
    delete (window as unknown as { __CH_EXT__?: boolean }).__CH_EXT__;
    delete (window as unknown as { __CH_BUNDLE__?: unknown }).__CH_BUNDLE__;
    delete (window as unknown as { __CH_VERSION__?: string }).__CH_VERSION__;
    delete (window as unknown as { __CH_EXT_VERSION__?: string }).__CH_EXT_VERSION__;
    vi.unstubAllGlobals();
  });

  it('tools.json lists files that exist on disk', () => {
    for (const t of toolsJson) {
      const name = t.file.replace(/^tools\//, '');
      const path = join(root, 'public/tools', name);
      expect(() => readFileSync(path, 'utf8')).not.toThrow();
      expect(readFileSync(path, 'utf8').length).toBeGreaterThan(20);
    }
  });

  it('opens menu from launcher.js with mocked fetch', async () => {
    (window as unknown as { __CH_BASE__: string }).__CH_BASE__ =
      'https://example.com/ConsoleHelper/tools/';

    const fetchMock = vi.fn(async (url: string) => {
      const u = String(url);
      if (u.includes('tools.json')) {
        return {
          ok: true,
          json: async () => toolsJson,
        } as Response;
      }
      return { ok: false, json: async () => [] } as Response;
    });
    vi.stubGlobal('fetch', fetchMock);

    const code = readFileSync(join(root, 'public/tools/launcher.js'), 'utf8');
    // eslint-disable-next-line no-eval
    await (0, eval)(code);

    await vi.waitFor(() => {
      expect(document.querySelector('[data-ch="1"]')).toBeTruthy();
    });

    const box = document.querySelector('[data-ch="1"]') as HTMLElement;
    expect(box.querySelector('input')).toBeNull();
    const links = [...box.querySelectorAll('a')] as HTMLAnchorElement[];
    const ext = links.find((a) => /расширение/i.test(a.textContent || ''));
    const credit = links.find((a) => /github\.com\/bogdanuz/i.test(a.textContent || ''));
    expect(ext).toBeUndefined();
    expect(box.querySelector('[data-ch-profile-hint]')).toBeNull();
    expect(credit?.href).toBe('https://github.com/bogdanuz');
    expect(credit?.target).toBe('_blank');
    expect(credit?.textContent).toMatch(/\d+\.\d+\.\d+/);
    const buttons = [...box.querySelectorAll('button')];
    expect(buttons.map((b) => b.textContent || '')).toEqual([
      'Выбрать область',
      'Вся страница',
      'Готовые таблицы · 0',
      'Снимок страницы',
    ]);
    const ready = buttons[2];
    expect(ready.disabled).toBe(true);
    expect(box.textContent || '').not.toMatch(/Документы/);
    expect(box.textContent || '').not.toMatch(/Excel, Word или PDF/);
    expect(box.textContent || '').not.toMatch(/Снимок экрана/);
    expect(box.textContent || '').not.toMatch(/Файлы и видео/);
    expect(box.querySelectorAll('[data-ch-group]').length).toBe(0);
    expect(document.activeElement).toBe(buttons[1]);

    buttons[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(document.activeElement).toBe(buttons[0]);
    buttons[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(buttons[1]);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.querySelector('[data-ch="1"]')).toBeNull();
  });

  it('traps Tab in the menu and moves focus with arrow keys', async () => {
    (window as unknown as { __CH_BASE__: string }).__CH_BASE__ =
      'https://example.com/ConsoleHelper/tools/';
    (window as unknown as { __CH_EXT__: boolean }).__CH_EXT__ = true;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (String(url).includes('tools.json')) {
          return { ok: true, json: async () => toolsJson } as Response;
        }
        return { ok: false, json: async () => [] } as Response;
      }),
    );
    const code = readFileSync(join(root, 'public/tools/launcher.js'), 'utf8');
    // eslint-disable-next-line no-eval
    await (0, eval)(code);
    await vi.waitFor(() => expect(document.querySelector('[data-ch="1"]')).toBeTruthy());
    const box = document.querySelector('[data-ch="1"]') as HTMLElement;
    expect(box.getAttribute('role')).toBe('dialog');
    const input = box.querySelector('input') as HTMLInputElement;
    expect(input.getAttribute('aria-label')).toMatch(/Поиск/);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    const firstBtn = box.querySelector('button:not([disabled])') as HTMLButtonElement;
    expect(document.activeElement).toBe(firstBtn);
    document.body.appendChild(document.createElement('button'));
    const outside = document.body.querySelector('button:last-of-type') as HTMLButtonElement;
    outside.focus();
    expect(outside).toBe(document.activeElement);
    document.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }),
    );
    expect(box.contains(document.activeElement)).toBe(true);
  });

  it('keeps one menu when openMenu races during a slow tools.json fetch', async () => {
    (window as unknown as { __CH_BASE__: string }).__CH_BASE__ =
      'https://example.com/ConsoleHelper/tools/';
    (window as unknown as { __CH_MODE__: string }).__CH_MODE__ = 'bind';
    const pending: Array<(value: Response) => void> = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            pending.push(resolve);
          }),
      ),
    );
    const code = readFileSync(join(root, 'public/tools/launcher.js'), 'utf8');
    // eslint-disable-next-line no-eval
    await (0, eval)(code);
    const open = (window as unknown as { __ch_openMenu: () => Promise<void> }).__ch_openMenu;
    const p1 = open();
    const p2 = open();
    expect(pending.length).toBeGreaterThanOrEqual(1);
    const answer = {
      ok: true,
      json: async () => toolsJson,
    } as Response;
    while (pending.length) pending.shift()!(answer);
    await Promise.all([p1, p2]);
    expect(document.querySelectorAll('[data-ch="1"]').length).toBe(1);
  });

  it('focuses the open menu instead of stacking a second panel', async () => {
    (window as unknown as { __CH_BASE__: string }).__CH_BASE__ =
      'https://example.com/ConsoleHelper/tools/';
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (String(url).includes('tools.json')) {
          return { ok: true, json: async () => toolsJson } as Response;
        }
        return { ok: false, json: async () => [] } as Response;
      }),
    );
    const code = readFileSync(join(root, 'public/tools/launcher.js'), 'utf8');
    // eslint-disable-next-line no-eval
    await (0, eval)(code);
    await vi.waitFor(() => expect(document.querySelector('[data-ch="1"]')).toBeTruthy());
    const open = (window as unknown as { __ch_openMenu: () => Promise<void> }).__ch_openMenu;
    await open();
    expect(document.querySelectorAll('[data-ch="1"]').length).toBe(1);
    expect(document.activeElement).toBe(document.querySelector('[data-ch="1"] [data-ch-capture="page"]'));
  });

  it('shows update tip for full bookmark when site version is newer', async () => {
    (window as unknown as { __CH_BASE__: string }).__CH_BASE__ =
      'https://example.com/ConsoleHelper/tools/';
    (window as unknown as { __CH_VERSION__: string }).__CH_VERSION__ = '0.29.0';
    (window as unknown as { __CH_BUNDLE__: { tools: unknown[]; sources: Record<string, string> } }).__CH_BUNDLE__ =
      {
        tools: toolsJson.filter((t) => t.id !== 'launcher'),
        sources: {},
      };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const u = String(url);
        if (u.includes('version.json')) {
          return { ok: true, json: async () => ({ version: '0.29.1' }) } as Response;
        }
        if (u.includes('tools.json')) {
          return { ok: true, json: async () => toolsJson } as Response;
        }
        return { ok: false, json: async () => [] } as Response;
      }),
    );
    const code = readFileSync(join(root, 'public/tools/launcher.js'), 'utf8');
    // eslint-disable-next-line no-eval
    await (0, eval)(code);
    await vi.waitFor(() => expect(document.querySelector('[data-ch="1"]')).toBeTruthy());
    await vi.waitFor(() => expect(document.querySelector('[data-ch-fat-update]')).toBeTruthy());
    expect(document.querySelector('[data-ch-fat-update]')?.textContent || '').toMatch(
      /На сайте уже 0\.29\.1.*0\.29\.0/s,
    );
    expect(document.querySelector('[data-ch-shell-update]')).toBeNull();
  });

  it('shows a shell update tip in the menu when the extension package is older than the site', async () => {
    (window as unknown as { __CH_BASE__: string }).__CH_BASE__ =
      'https://example.com/ConsoleHelper/tools/';
    (window as unknown as { __CH_EXT__: boolean }).__CH_EXT__ = true;
    (window as unknown as { __CH_EXT_VERSION__: string }).__CH_EXT_VERSION__ = '0.29.0';
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const u = String(url);
        if (u.includes('version.json')) {
          return { ok: true, json: async () => ({ version: '0.29.9' }) } as Response;
        }
        if (u.includes('tools.json')) {
          return { ok: true, json: async () => toolsJson } as Response;
        }
        return { ok: false, json: async () => [] } as Response;
      }),
    );
    const code = readFileSync(join(root, 'public/tools/launcher.js'), 'utf8');
    // eslint-disable-next-line no-eval
    await (0, eval)(code);
    const expected = compareShellVersion({ remote: '0.29.9', local: '0.29.0' });
    await vi.waitFor(() => expect(document.querySelector('[data-ch-shell-update]')).toBeTruthy());
    expect(document.querySelector('[data-ch-shell-update]')?.textContent || '').toContain(expected.text);
    expect(document.querySelector('[data-ch-profile-hint]')).toBeNull();
  });

  it('hides the shell tip when this site version was already dismissed', async () => {
    const mem: Record<string, string> = { 'ch-shell-update-dismiss': '0.29.9' };
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => (key in mem ? mem[key] : null),
      setItem: (key: string, value: string) => {
        mem[key] = value;
      },
      removeItem: (key: string) => {
        delete mem[key];
      },
    });
    (window as unknown as { __CH_BASE__: string }).__CH_BASE__ =
      'https://example.com/ConsoleHelper/tools/';
    (window as unknown as { __CH_EXT__: boolean }).__CH_EXT__ = true;
    (window as unknown as { __CH_EXT_VERSION__: string }).__CH_EXT_VERSION__ = '0.29.0';
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const u = String(url);
        if (u.includes('version.json')) {
          return { ok: true, json: async () => ({ version: '0.29.9' }) } as Response;
        }
        if (u.includes('tools.json')) {
          return { ok: true, json: async () => toolsJson } as Response;
        }
        return { ok: false, json: async () => [] } as Response;
      }),
    );
    const code = readFileSync(join(root, 'public/tools/launcher.js'), 'utf8');
    // eslint-disable-next-line no-eval
    await (0, eval)(code);
    await vi.waitFor(() => expect(document.querySelector('[data-ch="1"]')).toBeTruthy());
    await vi.waitFor(() => {
      const calls = vi.mocked(fetch).mock.calls.map((c) => String(c[0]));
      expect(calls.some((u) => u.includes('version.json'))).toBe(true);
    });
    await new Promise((resolve) => setTimeout(resolve, 30));
    expect(document.querySelector('[data-ch-shell-update]')).toBeNull();
  });

  it('hides the extension install link when the extension already marked the page', async () => {
    (window as unknown as { __CH_BASE__: string }).__CH_BASE__ =
      'https://example.com/ConsoleHelper/tools/';
    (window as unknown as { __CH_EXT__: boolean }).__CH_EXT__ = true;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (String(url).includes('tools.json')) {
          return { ok: true, json: async () => toolsJson } as Response;
        }
        return { ok: false, json: async () => [] } as Response;
      }),
    );
    const code = readFileSync(join(root, 'public/tools/launcher.js'), 'utf8');
    // eslint-disable-next-line no-eval
    await (0, eval)(code);
    await vi.waitFor(() => expect(document.querySelector('[data-ch="1"]')).toBeTruthy());
    const links = [...document.querySelectorAll('[data-ch="1"] a')].map((a) => a.textContent || '');
    expect(links.some((t) => /расширение/i.test(t))).toBe(false);
    expect(document.querySelector('[data-ch-profile-hint]')).toBeNull();
    const menu = document.querySelector('[data-ch="1"]') as HTMLElement;
    const input = menu.querySelector('input') as HTMLInputElement;
    input.value = 'скрин';
    input.dispatchEvent(new Event('input'));
    expect(menu.textContent || '').toMatch(/Снимок экрана/);
    input.value = 'нет-такого-пункта';
    input.dispatchEvent(new Event('input'));
    expect(menu.textContent || '').toContain('Ничего не найдено');
    expect(links.some((t) => /github\.com\/bogdanuz/i.test(t))).toBe(true);
    const tip = document.querySelector('[data-ch="1"] .ch-panel-title');
    expect(tip?.textContent || '').toMatch(/Уже из расширения/);
    input.value = '';
    input.dispatchEvent(new Event('input'));
    expect(menu.textContent || '').not.toMatch(/Файлы и видео/);
    expect(menu.textContent || '').toMatch(/Снимок экрана/);
  });

  it('counts a visible table and opens the editor for the whole page', async () => {
    document.body.innerHTML = `
      <table id="demo">
        <tr><th>Name</th><th>Qty</th></tr>
        <tr><td>Sample</td><td>2</td></tr>
      </table>`;
    for (const node of document.querySelectorAll('table, td, th, tr')) {
      (node as HTMLElement).getBoundingClientRect = () =>
        ({
          width: 200,
          height: 40,
          top: 0,
          left: 0,
          bottom: 40,
          right: 200,
          x: 0,
          y: 0,
          toJSON() {
            return {};
          },
        }) as DOMRect;
    }
    (window as unknown as { __CH_BASE__: string }).__CH_BASE__ =
      'https://example.com/ConsoleHelper/tools/';
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const u = String(url);
        if (u.includes('tools.json')) {
          return { ok: true, json: async () => toolsJson } as Response;
        }
        if (u.includes('text-to-table')) {
          return {
            ok: true,
            text: async () => 'window.__ch_seen = Object.assign({}, window.__CH_CAPTURE__);',
          } as Response;
        }
        return { ok: false, text: async () => '', json: async () => [] } as Response;
      }),
    );
    const code = readFileSync(join(root, 'public/tools/launcher.js'), 'utf8');
    // eslint-disable-next-line no-eval
    await (0, eval)(code);
    await vi.waitFor(() => expect(document.querySelector('[data-ch-ready-tables="1"]')).toBeTruthy());
    const ready = document.querySelector('[data-ch-ready-tables="1"]') as HTMLButtonElement;
    expect(ready.disabled).toBe(false);
    expect(ready.textContent).toBe('Готовые таблицы · 1');
    (document.querySelector('[data-ch-capture="page"]') as HTMLButtonElement).click();
    await vi.waitFor(() =>
      expect((window as unknown as { __ch_seen?: { mode: string; view: string } }).__ch_seen).toEqual({
        mode: 'page',
        view: 'table',
      }),
    );
    expect((window as unknown as { __CH_FROM_BOOKMARK__?: boolean }).__CH_FROM_BOOKMARK__).toBe(true);
    delete (window as unknown as { __ch_seen?: unknown }).__ch_seen;
    delete (window as unknown as { __CH_FROM_BOOKMARK__?: boolean }).__CH_FROM_BOOKMARK__;
    delete (window as unknown as { __CH_CAPTURE__?: unknown }).__CH_CAPTURE__;
  });

  it('dom-tables finds HTML table on fixture markup', () => {
    document.body.innerHTML = `
      <h1>Demo</h1>
      <table id="demo">
        <tr><th>Name</th><th>Budget</th></tr>
        <tr><td>Alpha</td><td>100</td></tr>
        <tr><td>Beta</td><td>200</td></tr>
        <tr><td>Gamma</td><td>300</td></tr>
      </table>`;

    // jsdom reports 0×0 boxes; tool skips invisible nodes — stub geometry
    for (const node of document.querySelectorAll('table, td, th, tr, body, div')) {
      (node as HTMLElement).getBoundingClientRect = () =>
        ({
          width: 200,
          height: 40,
          top: 0,
          left: 0,
          bottom: 40,
          right: 200,
          x: 0,
          y: 0,
          toJSON() {
            return {};
          },
        }) as DOMRect;
    }

    expect(document.querySelector('table')!.rows.length).toBe(4);

    const code = readFileSync(join(root, 'public/tools/dom-tables.js'), 'utf8');
    // eslint-disable-next-line no-eval
    (0, eval)(code);
    const info = document.querySelector('#__tp_ui .ch-panel-status');
    expect(info?.textContent).toMatch(/Найдено таблиц:\s*[1-9]/);
    (window as unknown as { __tp: { destroy: () => void } }).__tp.destroy();
  });
});
