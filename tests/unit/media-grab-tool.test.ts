/**
 * @vitest-environment jsdom
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as core from '../../src/core/mediaGrab';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const code = readFileSync(join(root, 'public/tools/media-grab.js'), 'utf8');

type Api = { destroy: () => void; _test: Record<string, (...args: never[]) => unknown> };
const api = () => (window as unknown as { __ch_media: Api }).__ch_media;
const open = () => (0, eval)(code);
const buttons = () => [...document.querySelectorAll<HTMLButtonElement>('[data-ch-media] button')];
const button = (label: string) => buttons().find((node) => node.textContent === label);
const statusText = () =>
  (document.querySelector('[data-ch-media] > div > div:nth-child(2)') as HTMLElement | null)?.textContent || '';
const noteText = () => document.querySelector('[data-ch-media-note]')?.textContent || '';
const wait = (ms = 30) => new Promise((resolve) => setTimeout(resolve, ms));
const isOn = (node?: HTMLElement) => /61, 139, 255|3d8bff/i.test(node?.style.background || '');

const MASTER = [
  '#EXTM3U',
  '#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x360',
  'low/index.m3u8',
  '#EXT-X-STREAM-INF:BANDWIDTH=5000000,RESOLUTION=1920x1080',
  'hd/index.m3u8',
].join('\n');

let fetchMock: ReturnType<typeof vi.fn>;

describe('media grab tool', () => {
  beforeEach(() => {
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, String(value)),
      removeItem: (key: string) => void store.delete(key),
      clear: () => store.clear(),
    });
    fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes('master.m3u8')) return new Response(MASTER, { status: 200 });
      return new Response(new Uint8Array([1, 2, 3]), { status: 200 });
    });
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    (window as unknown as { __ch_media?: Api }).__ch_media?.destroy?.();
    document.body.innerHTML = '';
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('opens a movable window with five tabs and matches the shared logic', () => {
    document.body.innerHTML =
      '<img src="https://cdn.example/cover.jpg" width="800" height="600">' +
      '<audio src="https://cdn.example/song.mp3"></audio>';
    open();
    const labels = buttons().map((node) => node.textContent);
    ['Изображения', 'Аудио', 'Видео', 'Файлы', 'Иконки', 'Списком', 'Плитки', 'Крупно', 'Закрыть', 'Обновить'].forEach(
      (label) => expect(labels).toContain(label),
    );
    expect(labels).toContain('Скачать архивом');
    expect(labels).not.toContain('Скачать иконки');
    expect(code).not.toContain('alert(');
    const t = api()._test as unknown as typeof core;
    expect(t.kindFromUrl('https://cdn.example/a.wav')).toBe(core.kindFromUrl('https://cdn.example/a.wav'));
    expect(t.kindFromUrl('https://cdn.example/a.docx')).toBe(core.kindFromUrl('https://cdn.example/a.docx'));
    expect(t.fileLabel('xlsx')).toBe(core.fileLabel('xlsx'));
    expect(t.extensionOf('https://cdn.example/a.PNG?x')).toBe(core.extensionOf('https://cdn.example/a.PNG?x'));
    expect(t.preferLargerImageUrl('https://cdn.example/pic-80x80.png')).toBe(
      core.preferLargerImageUrl('https://cdn.example/pic-80x80.png'),
    );
    const sample = [{ name: 'a.txt', data: new Uint8Array([7, 8]) }];
    expect([...t.buildStoreZip(sample)]).toEqual([...core.buildStoreZip(sample)]);
    expect(t.parseHlsMaster(MASTER, 'https://cdn.example/master.m3u8')).toEqual(
      core.parseHlsMaster(MASTER, 'https://cdn.example/master.m3u8'),
    );
    button('Аудио')?.click();
    expect(button('Проиграть')).toBeTruthy();
  });

  it('lists documents under Files and filters them by extension', () => {
    document.body.innerHTML =
      '<a href="https://cdn.example/report.pdf">r</a>' +
      '<a href="https://cdn.example/sheet.xlsx">s</a>' +
      '<a href="https://cdn.example/notes.pdf">n</a>' +
      '<a href="https://cdn.example/page.html">p</a>';
    open();
    button('Файлы')?.click();
    expect(statusText()).toContain('3 файлов');
    expect(document.querySelector('[data-ch-media]')?.textContent).toMatch(/PDF · (размер неизвестен|\d)/);
    expect(document.querySelector('[data-ch-media]')?.textContent).not.toContain('PDF · PDF');
    expect(document.querySelector('[data-ch-media]')?.textContent).toContain('таблица · XLSX');
    const extLabels = [...document.querySelectorAll('[data-ch-media-exts] button')].map((node) => node.textContent);
    expect(extLabels).toEqual(['Все', 'pdf', 'xlsx']);
    button('xlsx')?.click();
    expect(statusText()).toContain('1 файлов');
    button('Все')?.click();
    expect(statusText()).toContain('3 файлов');
  });

  it('shows icons as tiles and downloads them as one zip archive', async () => {
    document.head.innerHTML =
      '<link rel="icon" href="https://cdn.example/favicon.ico">' +
      '<link rel="apple-touch-icon" href="https://cdn.example/touch.png">';
    const created: Blob[] = [];
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL: (blob: Blob) => (created.push(blob), 'blob:x'), revokeObjectURL: () => {} }));
    const names: string[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      names.push(this.download);
    });
    open();
    button('Иконки')?.click();
    expect(isOn(button('Плитки'))).toBe(true);
    expect(document.querySelectorAll('[data-ch-media] img').length).toBe(2);
    button('Скачать архивом')?.click();
    await vi.waitFor(() => expect(names.length).toBe(1));
    expect(names[0]).toMatch(/-icons\.zip$/);
    expect(created[0]?.type).toBe('application/zip');
    expect(noteText()).toContain('Архив готов: 2');
    document.head.innerHTML = '';
  });

  it('keeps audio as a list even after tiles were picked for pictures', () => {
    document.body.innerHTML = '<audio src="https://cdn.example/song.mp3"></audio>';
    open();
    button('Плитки')?.click();
    button('Аудио')?.click();
    const list = button('Проиграть')?.closest('[data-ch-media] > div > div:nth-child(7)') as HTMLElement | null;
    expect(list?.style.flexDirection).toBe('column');
  });

  it('lists stream qualities and offers the address instead of a broken download', async () => {
    document.body.innerHTML =
      '<video src="https://cdn.example/live/low/index.m3u8"></video>' +
      '<video src="https://cdn.example/live/master.m3u8"></video>';
    open();
    button('Видео')?.click();
    await vi.waitFor(() => expect(document.querySelector('[data-ch-media]')?.textContent).toContain('1080p'));
    const text = document.querySelector('[data-ch-media]')?.textContent || '';
    expect(text).toContain('360p');
    expect(text.indexOf('master.m3u8 · 1080p')).toBeLessThan(text.indexOf('master.m3u8 · 360p'));
    expect(text).toContain('поток из кусков');
    expect(button('Копировать адрес')).toBeTruthy();
    expect(button('Скачать')).toBeFalsy();
  });

  describe('gluing a stream', () => {
    const PLAYLIST = 'https://cdn.example/live/hd/index.m3u8';
    const saved: { name: string; blob: Blob }[] = [];
    const blobBytes = (blob: Blob) =>
      new Promise<number[]>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve([...new Uint8Array(reader.result as ArrayBuffer)]);
        reader.readAsArrayBuffer(blob);
      });
    const serve = (routes: Record<string, () => Response | Promise<Response>>) =>
      fetchMock.mockImplementation(async (url: string, init?: RequestInit) => {
        if (init?.method === 'HEAD') return new Response('', { status: 200 });
        const route = routes[String(url)];
        return route ? route() : new Response('', { status: 404 });
      });
    const glueButton = () => button('Собрать файл');

    beforeEach(() => {
      saved.length = 0;
      document.title = 'Demo clip';
      document.body.innerHTML = `<video src="${PLAYLIST}"></video>`;
      let last: Blob | null = null;
      vi.stubGlobal(
        'URL',
        Object.assign(URL, { createObjectURL: (blob: Blob) => ((last = blob), 'blob:x'), revokeObjectURL: () => {} }),
      );
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
        if (last) saved.push({ name: this.download, blob: last });
      });
    });

    it('glues the pieces in play order into one file', async () => {
      serve({
        [PLAYLIST]: () =>
          new Response('#EXTM3U\n#EXTINF:4,\ns1.ts\n#EXTINF:4,\ns2.ts\n#EXTINF:2,\ns3.ts\n#EXT-X-ENDLIST'),
        'https://cdn.example/live/hd/s1.ts': () => new Promise((r) => setTimeout(() => r(new Response(new Uint8Array([1, 1]))), 30)),
        'https://cdn.example/live/hd/s2.ts': () => new Response(new Uint8Array([2])),
        'https://cdn.example/live/hd/s3.ts': () => new Response(new Uint8Array([3, 3, 3])),
      });
      open();
      button('Видео')?.click();
      glueButton()?.click();
      await vi.waitFor(() => expect(saved).toHaveLength(1));
      expect(saved[0].name).toBe('Demo clip.ts');
      expect(await blobBytes(saved[0].blob)).toEqual([1, 1, 2, 3, 3, 3]);
      expect(noteText()).toContain('Готово: 0:10');
      expect(noteText()).toContain('VLC');
      expect(glueButton()).toBeTruthy();
    });

    it('opens the simple AES-128 lock with the key from the site', async () => {
      const raw = new Uint8Array(16).map((_, i) => i + 1);
      const key = await crypto.subtle.importKey('raw', raw, { name: 'AES-CBC' }, false, ['encrypt']);
      const iv = new Uint8Array(16);
      iv[15] = 5;
      const locked = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-CBC', iv }, key, new Uint8Array([9, 8, 7])));
      serve({
        [PLAYLIST]: () =>
          new Response('#EXTM3U\n#EXT-X-MEDIA-SEQUENCE:5\n#EXT-X-KEY:METHOD=AES-128,URI="k.bin"\n#EXTINF:4,\na.ts\n#EXT-X-ENDLIST'),
        'https://cdn.example/live/hd/k.bin': () => new Response(raw),
        'https://cdn.example/live/hd/a.ts': () => new Response(locked),
      });
      open();
      button('Видео')?.click();
      glueButton()?.click();
      await vi.waitFor(() => expect(saved).toHaveLength(1));
      expect(await blobBytes(saved[0].blob)).toEqual([9, 8, 7]);
    });

    it('does not list the pieces of a stream it is gluing as new files', async () => {
      serve({
        [PLAYLIST]: () => new Response('#EXTM3U\n#EXT-X-MAP:URI="init.mp4"\n#EXTINF:4,\nv1.m4s\n#EXT-X-ENDLIST'),
        'https://cdn.example/live/hd/init.mp4': () => new Response(new Uint8Array([0])),
        'https://cdn.example/live/hd/v1.m4s': () => new Response(new Uint8Array([1])),
      });
      open();
      button('Видео')?.click();
      glueButton()?.click();
      await vi.waitFor(() => expect(saved).toHaveLength(1));
      expect(saved[0].name).toBe('Demo clip.mp4');
      const link = document.createElement('a');
      link.href = 'https://cdn.example/live/hd/init.mp4';
      document.body.appendChild(link);
      await new Promise((resolve) => setTimeout(resolve, 700));
      expect(document.querySelector('[data-ch-media]')?.textContent).not.toContain('init.mp4');
    });

    it('explains that a live broadcast cannot be glued', async () => {
      serve({ [PLAYLIST]: () => new Response('#EXTM3U\n#EXTINF:4,\na.ts') });
      open();
      button('Видео')?.click();
      glueButton()?.click();
      await vi.waitFor(() => expect(noteText()).toContain('прямой эфир'));
      expect(saved).toHaveLength(0);
    });

    it('stops on request and saves nothing', async () => {
      serve({
        [PLAYLIST]: () =>
          new Response('#EXTM3U\n' + Array.from({ length: 20 }, (_, i) => `#EXTINF:4,\np${i}.ts`).join('\n') + '\n#EXT-X-ENDLIST'),
        ...Object.fromEntries(
          Array.from({ length: 20 }, (_, i) => [
            `https://cdn.example/live/hd/p${i}.ts`,
            () => new Promise<Response>((r) => setTimeout(() => r(new Response(new Uint8Array([i]))), 20)),
          ]),
        ),
      });
      open();
      button('Видео')?.click();
      glueButton()?.click();
      await vi.waitFor(() => expect(button('Остановить')).toBeTruthy());
      button('Остановить')?.click();
      await vi.waitFor(() => expect(noteText()).toBe('Сборка остановлена.'));
      expect(saved).toHaveLength(0);
      expect(glueButton()).toBeTruthy();
    });

    it('offers gluing on each quality but not on the list of qualities', async () => {
      document.body.innerHTML = '<video src="https://cdn.example/live/master.m3u8"></video>';
      serve({ 'https://cdn.example/live/master.m3u8': () => new Response(MASTER) });
      open();
      button('Видео')?.click();
      await vi.waitFor(() => expect(document.querySelector('[data-ch-media]')?.textContent).toContain('1080p'));
      expect([...document.querySelectorAll('[data-ch-media] button')].filter((node) => node.textContent === 'Собрать файл')).toHaveLength(2);
    });
  });

  it('says plainly when the page video is closed', () => {
    document.body.innerHTML = '<video src="blob:https://site.example/1234"></video>';
    open();
    button('Видео')?.click();
    expect(statusText()).toContain('закрыта сайтом');
  });

  it('picks up a file the page loads after the window opened', async () => {
    open();
    expect(statusText()).toContain('Пока пусто');
    const img = document.createElement('img');
    img.src = 'https://cdn.example/late-photo.jpg';
    img.width = 640;
    img.height = 480;
    document.body.appendChild(img);
    await vi.waitFor(() => expect(noteText()).toContain('Поймал новые файлы: 1'), { timeout: 2000 });
    expect(statusText()).toContain('1 файлов');
  });

  it('remembers the last tab on this site', () => {
    open();
    button('Файлы')?.click();
    api().destroy();
    open();
    expect(isOn(button('Файлы'))).toBe(true);
    expect(isOn(button('Изображения'))).toBe(false);
  });

  it('copies the address and opens a tab when the site refuses the file', async () => {
    document.body.innerHTML = '<a href="https://cdn.example/report.pdf">r</a>';
    fetchMock.mockImplementation(async () => new Response('', { status: 403 }));
    const copied: string[] = [];
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: async (text: string) => void copied.push(text) },
    });
    const opened = vi.fn();
    vi.stubGlobal('open', opened);
    open();
    button('Файлы')?.click();
    button('Скачать')?.click();
    await vi.waitFor(() => expect(opened).toHaveBeenCalled());
    expect(copied).toEqual(['https://cdn.example/report.pdf']);
    expect(noteText()).toContain('адрес скопирован');
  });

  it('lets go of the mouse and the page after Close', async () => {
    const added = vi.spyOn(window, 'addEventListener');
    const removed = vi.spyOn(window, 'removeEventListener');
    open();
    const moves = added.mock.calls.filter(([type]) => type === 'mousemove').map(([, fn]) => fn);
    api().destroy();
    const freed = removed.mock.calls.filter(([type]) => type === 'mousemove').map(([, fn]) => fn);
    expect(moves.length).toBe(1);
    expect(freed).toContain(moves[0]);
    expect(document.querySelector('[data-ch-media]')).toBeNull();
    document.body.appendChild(document.createElement('img'));
    await wait(700);
    expect(document.querySelector('[data-ch-media]')).toBeNull();
  });
});
