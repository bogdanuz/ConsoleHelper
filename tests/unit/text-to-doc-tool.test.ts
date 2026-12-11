/**
 * @vitest-environment jsdom
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as core from '../../src/core/textDoc';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const code = readFileSync(join(root, 'public/tools/text-to-doc.js'), 'utf8');
const article = readFileSync(join(root, 'tests/fixtures/text-doc/article.html'), 'utf8');
const pictures = readFileSync(join(root, 'tests/fixtures/text-doc/pictures.html'), 'utf8');
const png = (width: number, height: number) => {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
};

type Api = { destroy: () => void; _test: typeof core };
const api = () => (window as unknown as { __ch_textdoc?: Api }).__ch_textdoc;
const open = () => (0, eval)(code);
const button = (label: string) =>
  [...document.querySelectorAll<HTMLButtonElement>('[data-ch-textdoc] button')].find((node) => node.textContent === label);
const statusText = () => document.querySelector('[data-ch-textdoc-status]')?.textContent || '';
const noteText = () => document.querySelector('[data-ch-textdoc-note]')?.textContent || '';
const blobText = (blob: Blob) =>
  new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new TextDecoder().decode(new Uint8Array(reader.result as ArrayBuffer)));
    reader.readAsArrayBuffer(blob);
  });
const esc = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

describe('text to document tool', () => {
  const saved: { name: string; blob: Blob }[] = [];

  beforeEach(() => {
    saved.length = 0;
    document.title = 'Demo page title';
    document.body.innerHTML = article;
    let last: Blob | null = null;
    vi.stubGlobal(
      'URL',
      Object.assign(URL, {
        createObjectURL: (blob: Blob) => ((last = blob), 'blob:demo'),
        revokeObjectURL: () => {},
      }),
    );
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      if (last) saved.push({ name: this.download, blob: last });
    });
  });

  afterEach(() => {
    api()?.destroy();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('opens with the article only and the same reading as the shared logic', () => {
    open();
    expect(statusText()).toBe('16 блоков, 4 заголовков, 1 ссылок.');
    const text = document.querySelector('[data-ch-textdoc]')?.textContent || '';
    expect(text).toContain('Sample guide');
    expect(text).not.toContain('We use cookies');
    expect(text).not.toContain('Buy now');
    expect(text).not.toContain('Copyright demo');
    ['Вся статья', 'Обвести кусок', 'Оглавление: есть', 'Скачать Word', 'Сохранить PDF', 'Закрыть'].forEach((label) =>
      expect(button(label), label).toBeTruthy(),
    );
    expect(code).not.toContain('alert(');
    const t = api()!._test;
    const mine = t.blocksFromElement(t.pickMainContent(document));
    expect(mine).toEqual(core.blocksFromElement(core.pickMainContent(document)));
    const opts = { title: 'Demo', source: 'https://example.com/', toc: true };
    expect(t.buildDocumentXml(mine, opts)).toEqual(core.buildDocumentXml(mine, opts));
    expect([...t.buildDocx(mine, opts)]).toEqual([...core.buildDocx(mine, opts)]);
    expect(t.buildPrintHtml(mine, opts)).toBe(core.buildPrintHtml(mine, opts));
    expect(t.safeFileName('a:b')).toBe(core.safeFileName('a:b'));
  });

  it('drops a block on click and brings it back on a second click', () => {
    open();
    const block = () => document.querySelector<HTMLElement>('[data-ch-textdoc-block="1"]')!;
    block().click();
    expect(statusText()).toBe('15 блоков, 4 заголовков, 0 ссылок. Убрано: 1.');
    expect(block().style.textDecoration).toBe('line-through');
    block().click();
    expect(statusText()).toBe('16 блоков, 4 заголовков, 1 ссылок.');
  });

  it('downloads a Word file named after the article without dropped blocks', async () => {
    open();
    document.querySelector<HTMLElement>('[data-ch-textdoc-block="12"]')!.click();
    button('Скачать Word')!.click();
    await vi.waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0].name).toBe('Sample guide.docx');
    expect(saved[0].blob.type).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    const text = await blobText(saved[0].blob);
    expect(text).toContain('Inner paragraph');
    expect(text).not.toContain('>tail<');
    expect(text).toContain('Оглавление');
    expect(noteText()).toBe('Файл Word скачан.');
  });

  it('leaves out the table of contents when the person switches it off', async () => {
    open();
    button('Оглавление: есть')!.click();
    expect(button('Оглавление: нет')).toBeTruthy();
    button('Скачать Word')!.click();
    await vi.waitFor(() => expect(saved).toHaveLength(1));
    const text = await blobText(saved[0].blob);
    expect(text).not.toContain('Оглавление');
  });

  it('prepares a clean print page for PDF', () => {
    open();
    button('Сохранить PDF')!.click();
    const frame = document.querySelector<HTMLIFrameElement>('[data-ch-textdoc-print]');
    expect(frame).toBeTruthy();
    expect(frame!.srcdoc).toContain('<title>Sample guide</title>');
    expect(frame!.srcdoc).toContain('href="https://example.com/more"');
    expect(frame!.srcdoc).not.toContain('Buy now');
    expect(noteText()).toContain('Сохранить как PDF');
  });

  it('lets the person cancel drawing a region with Esc and stays open', () => {
    open();
    button('Обвести кусок')!.click();
    expect(document.querySelector('[data-ch-textdoc-pick]')).toBeTruthy();
    esc();
    expect(document.querySelector('[data-ch-textdoc-pick]')).toBeNull();
    expect(api()).toBeTruthy();
    esc();
    expect(api()).toBeUndefined();
    expect(document.querySelector('[data-ch-textdoc]')).toBeNull();
  });

  it('says what to do when the drawn piece is too small', () => {
    open();
    button('Обвести кусок')!.click();
    const layer = document.querySelector<HTMLElement>('[data-ch-textdoc-pick]')!;
    layer.dispatchEvent(new MouseEvent('mousedown', { clientX: 10, clientY: 10, bubbles: true }));
    layer.dispatchEvent(new MouseEvent('mouseup', { clientX: 12, clientY: 12, bubbles: true }));
    expect(noteText()).toContain('слишком маленький');
    expect(statusText()).toContain('16 блоков');
  });

  it('puts article pictures into Word and says how many the site did not give', async () => {
    document.body.innerHTML = pictures;
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const asked: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        asked.push(url);
        if (url.endsWith('big.png')) return { ok: true, arrayBuffer: async () => png(800, 400).buffer };
        throw new TypeError('blocked');
      }),
    );
    open();
    expect(statusText()).toBe('7 блоков, 1 заголовков, 0 ссылок, 3 картинок.');
    expect(document.querySelectorAll('[data-ch-textdoc-block] img')).toHaveLength(3);
    const t = api()!._test;
    const mine = t.blocksFromElement(t.pickMainContent(document));
    expect(mine).toEqual(core.blocksFromElement(core.pickMainContent(document)));
    expect(t.sniffImage(png(800, 400))).toEqual(core.sniffImage(png(800, 400)));
    const images = { 'https://img.example/big.png': { data: png(800, 400), ext: 'png' as const, width: 800, height: 400 } };
    expect([...t.buildDocx(mine, { title: 'Pics' }, images)]).toEqual([...core.buildDocx(mine, { title: 'Pics' }, images)]);

    button('Скачать Word')!.click();
    await vi.waitFor(() => expect(saved).toHaveLength(1));
    expect(asked).toHaveLength(3);
    const text = await blobText(saved[0].blob);
    expect(text).toContain('word/media/image1.png');
    expect(text.match(/<w:drawing>/g)).toHaveLength(1);
    expect(noteText()).toBe('Файл Word скачан. Картинок не вошло: 2 (сайт не отдал).');
  });

  it('switches all pictures off with one button and brings back one picture by click', async () => {
    document.body.innerHTML = pictures;
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => png(100, 50).buffer })));
    open();
    button('Картинки: есть')!.click();
    expect(button('Картинки: нет')).toBeTruthy();
    expect(statusText()).toBe('4 блоков, 1 заголовков, 0 ссылок.');
    document.querySelector<HTMLElement>('[data-ch-textdoc-block="2"]')!.click();
    expect(button('Картинки: есть')).toBeTruthy();
    expect(statusText()).toBe('5 блоков, 1 заголовков, 0 ссылок, 1 картинок. Убрано: 2.');
    button('Скачать Word')!.click();
    await vi.waitFor(() => expect(saved).toHaveLength(1));
    const text = await blobText(saved[0].blob);
    expect(text.match(/<w:drawing>/g)).toHaveLength(1);
    expect(noteText()).toBe('Файл Word скачан.');
  });

  it('warns instead of saving an empty document', () => {
    document.body.innerHTML = '<div></div>';
    open();
    expect(statusText()).toContain('Текста не нашлось');
    button('Скачать Word')!.click();
    expect(saved).toHaveLength(0);
    expect(noteText()).toContain('ничего нет');
  });

  it('lets go of the mouse after Close', () => {
    const added = vi.spyOn(window, 'addEventListener');
    const removed = vi.spyOn(window, 'removeEventListener');
    open();
    const moves = added.mock.calls.filter(([type]) => type === 'mousemove').map(([, fn]) => fn);
    button('Закрыть')!.click();
    const freed = removed.mock.calls.filter(([type]) => type === 'mousemove').map(([, fn]) => fn);
    expect(moves).toHaveLength(1);
    expect(freed).toContain(moves[0]);
  });
});
