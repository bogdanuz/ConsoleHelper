/**
 * @vitest-environment jsdom
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const code = readFileSync(join(root, 'public/tools/pdf-to-text.js'), 'utf8');

function button(label: string) {
  return [...document.querySelectorAll('button')].find((node) => node.textContent === label) as HTMLButtonElement;
}

function openPdf(options?: { pages?: number; holdRecognition?: boolean; table?: boolean }) {
  const pages = options?.pages ?? 1;
  const scales: number[] = [];
  const modes: string[] = [];
  let release: (() => void) | null = null;
  HTMLCanvasElement.prototype.getContext = (() => ({})) as unknown as typeof HTMLCanvasElement.prototype.getContext;
  (window as unknown as { pdfjsLib: unknown }).pdfjsLib = {
    getDocument: () => ({
      promise: Promise.resolve({
        numPages: pages,
        getPage: async (n: number) => ({
          getViewport: (opts?: { scale?: number }) => {
            const scale = opts?.scale ?? 1;
            scales.push(scale);
            return {
              width: 100 * scale,
              height: 80 * scale,
              convertToPdfPoint: (x: number, y: number) => [x, 80 - y],
            };
          },
          render: () => ({ promise: Promise.resolve() }),
          getTextContent: async () => ({
            items: [{ str: n === 1 ? 'Alpha' : 'Beta', transform: [1, 0, 0, 1, 10, 40], width: 40, height: 10 }],
          }),
        }),
      }),
    }),
    GlobalWorkerOptions: {},
  };
  (window as unknown as { Tesseract: unknown }).Tesseract = {
    createWorker: async () => ({
      setParameters: async (params: { tessedit_pageseg_mode?: string }) => {
        if (params.tessedit_pageseg_mode) modes.push(params.tessedit_pageseg_mode);
      },
      recognize: () =>
        new Promise((resolve) => {
          const finish = () =>
            resolve({
              data: {
                words: [{ text: 'Noise', confidence: 90, bbox: { x0: 70, y0: 10, x1: 110, y1: 24 } }],
              },
            });
          if (options?.holdRecognition) release = finish;
          else finish();
        }),
      terminate: async () => {},
    }),
  };
  const originalFetch = globalThis.fetch;
  globalThis.fetch = (async () =>
    new Response(new Uint8Array([1, 2, 3, 4]), { status: 200, headers: { 'content-length': '4' } })) as typeof fetch;
  (0, eval)(code);
  if (options?.table) button('Таблица').click();
  const input = document.querySelector('input[type="file"]') as HTMLInputElement;
  const raw = new Uint8Array([37, 80, 68, 70]);
  const file = new File([raw], 'demo.pdf', { type: 'application/pdf' });
  Object.defineProperty(file, 'arrayBuffer', { configurable: true, value: async () => raw.buffer });
  Object.defineProperty(input, 'files', { configurable: true, value: [file] });
  return {
    scales,
    modes,
    opening: input.onchange?.(new Event('change')),
    armed: () => release != null,
    release: () => release?.(),
    restoreFetch: () => {
      globalThis.fetch = originalFetch;
    },
  };
}

describe('pdf 0.17 window', () => {
  afterEach(() => {
    (window as unknown as { __pdf?: { destroy: () => void } }).__pdf?.destroy?.();
    document.querySelectorAll('[data-pdf]').forEach((node) => node.remove());
    delete (window as unknown as { pdfjsLib?: unknown }).pdfjsLib;
    delete (window as unknown as { Tesseract?: unknown }).Tesseract;
  });

  it('shows the page number and keeps a progress row from pushing the field', async () => {
    const opened = openPdf();
    const styles = [...document.querySelectorAll('[data-pdf] div')].map((node) => node.getAttribute('style') || '');
    expect(styles.some((style) => /min-height:\s*28px/.test(style) && /visibility:\s*hidden/.test(style))).toBe(true);
    await opened.opening;
    opened.restoreFetch();
    expect(document.querySelector('[data-pdf-page]')?.textContent).toBe('Страница 1 из 1');
    expect(document.querySelector('textarea')?.value).toContain('Alpha');
  });

  it('grows the page when Крупнее is pressed and reads a larger picture', async () => {
    const opened = openPdf();
    await opened.opening;
    const before = document.querySelector('canvas')?.width || 0;
    button('Крупнее').click();
    await new Promise((resolve) => setTimeout(resolve, 30));
    const after = document.querySelector('canvas')?.width || 0;
    opened.restoreFetch();
    expect(after).toBeGreaterThan(before);
    expect(opened.scales.some((scale) => scale > 3)).toBe(true);
  });

  it('closes from the big window without folding first', async () => {
    const opened = openPdf();
    await opened.opening;
    opened.restoreFetch();
    button('Закрыть').click();
    expect((window as unknown as { __pdf?: unknown }).__pdf).toBeUndefined();
    expect(document.querySelector('[data-pdf]')).toBeNull();
  });

  it('does not replace text the person already edited', async () => {
    const opened = openPdf({ holdRecognition: true });
    await opened.opening;
    const startedArm = Date.now();
    while (!opened.armed()) {
      if (Date.now() - startedArm > 1500) throw new Error('recognition did not start');
      await new Promise((resolve) => setTimeout(resolve, 15));
    }
    const field = document.querySelector('textarea') as HTMLTextAreaElement;
    field.value = 'Моя правка';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    opened.release();
    const started = Date.now();
    let status = '';
    while (Date.now() - started < 1500) {
      status = document.querySelector('[data-pdf-status]')?.textContent || '';
      if (status.includes('Поле не менял')) break;
      await new Promise((resolve) => setTimeout(resolve, 15));
    }
    opened.restoreFetch();
    expect(field.value).toBe('Моя правка');
    expect(status).toContain('Поле не менял');
  });

  it('downloads Excel from the edited field', async () => {
    (0, eval)(code);
    const calls: string[][][] = [];
    (window as unknown as { __CH_Studio: { mount: () => object; downloadXlsx: (rows: string[][]) => Promise<boolean> } }).__CH_Studio = {
      mount: () => ({}),
      downloadXlsx: async (rows) => {
        calls.push(rows);
        return true;
      },
    };
    const api = (window as unknown as { __pdf: { _test: { setMerged: (glyphs: unknown[]) => void } } }).__pdf;
    api._test.setMerged([{ text: 'Budget', x: 0, y: 20, w: 40, h: 10 }]);
    const field = document.querySelector('textarea') as HTMLTextAreaElement;
    field.value = 'Своя\tСтрока';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    button('Скачать Excel').click();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(calls[0]).toEqual([['Своя', 'Строка']]);
  });

  it('uses the table reading mode only for the table view', async () => {
    const opened = openPdf({ table: true });
    await opened.opening;
    const started = Date.now();
    while (!opened.modes.length && Date.now() - started < 1500) {
      await new Promise((resolve) => setTimeout(resolve, 15));
    }
    opened.restoreFetch();
    expect(opened.modes).toContain('6');
  });

  it('labels every page when the whole file is shown', async () => {
    const opened = openPdf({ pages: 2 });
    await opened.opening;
    button('Весь файл').click();
    const started = Date.now();
    let field = '';
    while (Date.now() - started < 1500) {
      field = document.querySelector('textarea')?.value || '';
      if (field.includes('Страница 2') && field.includes('Beta')) break;
      await new Promise((resolve) => setTimeout(resolve, 15));
    }
    opened.restoreFetch();
    expect(field).toContain('Страница 1');
    expect(field).toContain('Alpha');
    expect(field).toContain('Страница 2');
    expect(field).toContain('Beta');
  });
});
