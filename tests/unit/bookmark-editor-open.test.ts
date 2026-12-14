/**
 * @vitest-environment jsdom
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const tableCode = readFileSync(join(root, 'public/tools/text-to-table.js'), 'utf8');

describe('bookmark opens the editor', () => {
  afterEach(() => {
    (window as unknown as { __tx?: { destroy: () => void } }).__tx?.destroy();
    (window as unknown as { __ch_textdoc?: { destroy: () => void } }).__ch_textdoc?.destroy();
    delete (window as unknown as { __CH_FROM_BOOKMARK__?: boolean }).__CH_FROM_BOOKMARK__;
    delete (window as unknown as { __CH_CAPTURE__?: unknown }).__CH_CAPTURE__;
    delete (window as unknown as { __CH_BASE__?: string }).__CH_BASE__;
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
  });

  it('opens the table editor for the whole page without an article button', async () => {
    document.body.innerHTML = '<article><p>Sample item for the editor.</p></article>';
    Range.prototype.getBoundingClientRect = () =>
      ({
        width: 0,
        height: 0,
        top: 0,
        left: 0,
        bottom: 0,
        right: 0,
        x: 0,
        y: 0,
        toJSON() {
          return {};
        },
      }) as DOMRect;
    (window as unknown as { __CH_BASE__: string }).__CH_BASE__ =
      'https://example.com/ConsoleHelper/tools/';
    (window as unknown as { __CH_FROM_BOOKMARK__: boolean }).__CH_FROM_BOOKMARK__ = true;
    (window as unknown as { __CH_CAPTURE__: { mode: string; view: string } }).__CH_CAPTURE__ = {
      mode: 'page',
      view: 'table',
    };
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        const u = String(url);
        if (u.includes('table-studio.js')) {
          return {
            ok: true,
            text: async () => readFileSync(join(root, 'public/tools/table-studio.js'), 'utf8'),
          } as Response;
        }
        return { ok: false, text: async () => '' } as Response;
      }),
    );
    // eslint-disable-next-line no-eval
    (0, eval)(tableCode);
    expect(document.querySelector('[data-ch-view-text]')).toBeNull();
    const studio = document.querySelector('.ch-panel-studio') as HTMLElement;
    expect(studio?.style.display).toBe('flex');
    expect(studio.textContent || '').toMatch(/В меню/);
    expect(studio.textContent || '').toMatch(/Скачать Excel/);
    expect(studio.textContent || '').toMatch(/Скачать Word/);
    expect(studio.textContent || '').not.toMatch(/Статья/);
  });
});
