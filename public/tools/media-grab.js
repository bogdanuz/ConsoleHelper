(() => {
  window.__ch_media?.destroy?.();

  const AUDIO = /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|weba|wma|aiff?|aif|mid|midi)(\?|#|$)/i;
  const VIDEO = /\.(mp4|m4v|webm|ogv|mov|mkv|avi|m3u8|mpd)(\?|#|$)/i;
  const IMAGE = /\.(jpe?g|png|gif|webp|avif|bmp|svg|ico|tiff?)(\?|#|$)/i;
  const FILE =
    /\.(pdf|docx?|odt|rtf|xlsx?|xlsm|ods|csv|pptx?|odp|zip|rar|7z|tar|gz|txt|epub|vtt|srt)(\?|#|$)/i;

  const kindFromUrl = (url) => {
    const value = String(url || '');
    if (AUDIO.test(value)) return 'audio';
    if (VIDEO.test(value)) return 'video';
    if (FILE.test(value)) return 'file';
    if (/\.ico(\?|#|$)/i.test(value) || /favicon/i.test(value)) return 'icon';
    if (IMAGE.test(value)) return 'image';
    return null;
  };
  const kindFromType = (mime) => {
    const value = String(mime || '').toLowerCase();
    if (!value) return null;
    if (value.startsWith('audio/')) return 'audio';
    if (value.startsWith('video/') || value.includes('mpegurl') || value.includes('dash+xml')) return 'video';
    if (value.includes('icon')) return 'icon';
    if (value.startsWith('image/')) return 'image';
    if (
      /pdf|msword|officedocument|opendocument|ms-excel|ms-powerpoint|zip|rar|7z|x-tar|gzip|epub|rtf/.test(value) ||
      /^text\/(csv|plain|vtt)/.test(value)
    ) {
      return 'file';
    }
    return null;
  };
  const fileNameFromUrl = (url, fallback) => {
    try {
      const path = new URL(url, location.href).pathname;
      const raw = path.split('/').filter(Boolean).pop() || fallback;
      return decodeURIComponent(raw) || fallback;
    } catch {
      return fallback;
    }
  };
  const formatBytes = (bytes) => {
    if (bytes == null || !Number.isFinite(bytes) || bytes < 0) return 'размер неизвестен';
    if (bytes >= 1048576) return (bytes / 1048576).toFixed(2) + ' МБ';
    if (bytes >= 1024) return (bytes / 1024).toFixed(1) + ' КБ';
    return bytes + ' Б';
  };
  const isLikelyJunkImage = (item) => {
    const blob = `${item.name || ''} ${item.url}`.toLowerCase();
    if (/favicon|sprite|spacer|pixel|1x1|blank\.gif|tracking|badge/.test(blob)) return true;
    if (/\.ico(\?|#|$)/i.test(item.url)) return true;
    if (item.width && item.height && item.width > 0 && item.height > 0 && item.width <= 48 && item.height <= 48) {
      return true;
    }
    return false;
  };
  const preferLargerImageUrl = (url) => {
    try {
      const parsed = new URL(url, location.href);
      parsed.pathname = parsed.pathname
        .replace(/-\d{2,4}x\d{2,4}(?=\.)/i, '')
        .replace(/_(?:thumb|small|medium|preview)(?=\.)/i, '');
      ['w', 'h', 'width', 'height', 'resize', 'size', 'fit'].forEach((key) => parsed.searchParams.delete(key));
      return parsed.href;
    } catch {
      return url;
    }
  };
  const videoLabel = (url, width, height) => {
    if (width && height) return width + '×' + height;
    const pair = String(url).match(/(\d{3,4})[xх×](\d{3,4})/i);
    if (pair) return pair[1] + '×' + pair[2];
    const progressive = String(url).match(/(?:^|[^\d])(\d{3,4})p(?:[^\d]|$)/i);
    if (progressive) return progressive[1] + 'p';
    return 'кадр неизвестен';
  };
  const extensionOf = (url) => {
    try {
      const path = new URL(url, location.href).pathname;
      const last = path.split('/').pop() || '';
      const match = last.match(/\.([a-z0-9]{1,5})$/i);
      return match ? match[1].toLowerCase() : '';
    } catch {
      return '';
    }
  };
  const fileLabel = (ext) => {
    const value = String(ext || '').toLowerCase();
    if (value === 'pdf') return 'PDF';
    if (/^(docx?|odt|rtf)$/.test(value)) return 'документ';
    if (/^(xlsx?|xlsm|ods|csv)$/.test(value)) return 'таблица';
    if (/^(pptx?|odp)$/.test(value)) return 'презентация';
    if (/^(zip|rar|7z|tar|gz)$/.test(value)) return 'архив';
    if (value === 'txt') return 'текст';
    if (/^(vtt|srt)$/.test(value)) return 'субтитры';
    if (value === 'epub') return 'книга';
    return 'файл';
  };
  const listExtensions = (rows) => {
    const set = new Set();
    rows.forEach((row) => {
      const ext = extensionOf(row.url);
      if (ext) set.add(ext);
    });
    return [...set].sort();
  };
  const filterByExtension = (rows, ext) => (ext ? rows.filter((row) => extensionOf(row.url) === ext) : rows);
  const isSegmentedStream = (url) => /\.(m3u8|mpd)(\?|#|$)/i.test(String(url || ''));
  const isClosedSource = (url) => /^(blob|mediasource):/i.test(String(url || ''));
  const uniqueName = (name, used) => {
    const clean = String(name || 'file').replace(/[\\/:*?"<>|]+/g, '_') || 'file';
    if (!used.has(clean)) {
      used.add(clean);
      return clean;
    }
    const dot = clean.lastIndexOf('.');
    const stem = dot > 0 ? clean.slice(0, dot) : clean;
    const tail = dot > 0 ? clean.slice(dot) : '';
    let index = 2;
    while (used.has(stem + ' (' + index + ')' + tail)) index++;
    const next = stem + ' (' + index + ')' + tail;
    used.add(next);
    return next;
  };
  let crcTable = null;
  const crc32 = (bytes) => {
    if (!crcTable) {
      crcTable = [];
      for (let n = 0; n < 256; n++) {
        let c = n;
        for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        crcTable.push(c >>> 0);
      }
    }
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  };
  const buildStoreZip = (entries) => {
    const encoder = new TextEncoder();
    const locals = [];
    const centrals = [];
    let offset = 0;
    entries.forEach((entry) => {
      const name = encoder.encode(entry.name);
      const crc = crc32(entry.data);
      const size = entry.data.length;
      const local = new Uint8Array(30 + name.length + size);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(12, 33, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, size, true);
      lv.setUint32(22, size, true);
      lv.setUint16(26, name.length, true);
      local.set(name, 30);
      local.set(entry.data, 30 + name.length);
      const central = new Uint8Array(46 + name.length);
      const cv = new DataView(central.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(14, 33, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, size, true);
      cv.setUint32(24, size, true);
      cv.setUint16(28, name.length, true);
      cv.setUint32(42, offset, true);
      central.set(name, 46);
      locals.push(local);
      centrals.push(central);
      offset += local.length;
    });
    const centralSize = centrals.reduce((sum, part) => sum + part.length, 0);
    const end = new Uint8Array(22);
    const ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    const out = new Uint8Array(offset + centralSize + end.length);
    let at = 0;
    [...locals, ...centrals, end].forEach((part) => {
      out.set(part, at);
      at += part.length;
    });
    return out;
  };
  const readAttrs = (line) => {
    const out = {};
    const re = /([A-Z0-9-]+)=("[^"]*"|[^,]*)/g;
    let match;
    while ((match = re.exec(line))) out[match[1]] = match[2].replace(/^"|"$/g, '');
    return out;
  };
  const parseHlsMaster = (text, baseUrl) => {
    const lines = String(text || '').split(/\r?\n/).map((line) => line.trim());
    if (!lines.some((line) => line.startsWith('#EXTM3U'))) return [];
    const resolve = (value) => {
      try {
        return new URL(value, baseUrl).href;
      } catch {
        return value;
      }
    };
    const out = [];
    lines.forEach((line, index) => {
      if (line.startsWith('#EXT-X-STREAM-INF:')) {
        const attrs = readAttrs(line.slice(18));
        const next = lines.slice(index + 1).find((value) => value && !value.startsWith('#'));
        if (!next) return;
        const res = (attrs.RESOLUTION || '').match(/(\d+)x(\d+)/i);
        const width = res ? Number(res[1]) : null;
        const height = res ? Number(res[2]) : null;
        const bandwidth = attrs.BANDWIDTH ? Number(attrs.BANDWIDTH) : null;
        const label = height
          ? height + 'p'
          : bandwidth
            ? Math.round(bandwidth / 1000) + ' кбит/с'
            : 'качество неизвестно';
        out.push({ url: resolve(next), kind: 'video', label, width, height, bandwidth });
      } else if (line.startsWith('#EXT-X-MEDIA:')) {
        const attrs = readAttrs(line.slice(13));
        if (attrs.TYPE !== 'AUDIO' || !attrs.URI) return;
        const label = attrs.NAME || attrs.LANGUAGE || 'звуковая дорожка';
        out.push({ url: resolve(attrs.URI), kind: 'audio', label, width: null, height: null, bandwidth: null });
      }
    });
    return out.sort((a, b) => (b.height || 0) - (a.height || 0) || (b.bandwidth || 0) - (a.bandwidth || 0));
  };
  const readRange = (value, nextOffset) => {
    const match = String(value || '').match(/^(\d+)(?:@(\d+))?$/);
    if (!match) return null;
    const length = Number(match[1]);
    const offset = match[2] != null ? Number(match[2]) : nextOffset;
    return { offset, length };
  };
  const parseHlsMedia = (text, baseUrl) => {
    const lines = String(text || '').split(/\r?\n/).map((line) => line.trim());
    const resolve = (value) => {
      try {
        return new URL(value, baseUrl).href;
      } catch {
        return value;
      }
    };
    const plan = { pieces: [], init: null, initRange: null, finished: false, protectedBy: null, seconds: 0, ext: 'ts' };
    let sequence = 0;
    let duration = 0;
    let key = null;
    let range = null;
    let nextOffset = 0;
    lines.forEach((line) => {
      if (line.startsWith('#EXT-X-MEDIA-SEQUENCE:')) sequence = Number(line.slice(22)) || 0;
      else if (line.startsWith('#EXTINF:')) duration = parseFloat(line.slice(8)) || 0;
      else if (line.startsWith('#EXT-X-ENDLIST')) plan.finished = true;
      else if (line.startsWith('#EXT-X-BYTERANGE:')) range = readRange(line.slice(17), nextOffset);
      else if (line.startsWith('#EXT-X-MAP:')) {
        const attrs = readAttrs(line.slice(11));
        if (attrs.URI) plan.init = resolve(attrs.URI);
        if (attrs.BYTERANGE) plan.initRange = readRange(attrs.BYTERANGE, 0);
      } else if (line.startsWith('#EXT-X-KEY:')) {
        const attrs = readAttrs(line.slice(11));
        const method = (attrs.METHOD || 'NONE').toUpperCase();
        if (method === 'NONE') key = null;
        else if (method === 'AES-128' && attrs.URI) key = { method, uri: resolve(attrs.URI), iv: attrs.IV || null };
        else {
          key = { method, uri: attrs.URI ? resolve(attrs.URI) : '', iv: attrs.IV || null };
          plan.protectedBy = method;
        }
      } else if (line.startsWith('#EXT-X-SESSION-KEY:')) {
        const method = (readAttrs(line.slice(19)).METHOD || '').toUpperCase();
        if (method && method !== 'NONE' && method !== 'AES-128') plan.protectedBy = method;
      } else if (line && !line.startsWith('#')) {
        plan.pieces.push({ url: resolve(line), duration, sequence, key, range });
        plan.seconds += duration;
        if (range) nextOffset = range.offset + range.length;
        sequence++;
        duration = 0;
        range = null;
      }
    });
    if (lines.some((line) => line.startsWith('#EXT-X-STREAM-INF:'))) {
      plan.pieces = [];
      plan.seconds = 0;
    }
    const first = plan.pieces[0] ? extensionOf(plan.pieces[0].url) : '';
    if (plan.init || /^(m4s|mp4|m4v|cmfv|cmfa)$/.test(first)) plan.ext = 'mp4';
    else if (/^(aac|mp3|ac3|ec3)$/.test(first)) plan.ext = first;
    return plan;
  };
  const pieceIv = (piece) => {
    const out = new Uint8Array(16);
    const hex = piece.key && piece.key.iv ? piece.key.iv.replace(/^0x/i, '') : '';
    if (hex) {
      const padded = hex.padStart(32, '0').slice(-32);
      for (let i = 0; i < 16; i++) out[i] = parseInt(padded.slice(i * 2, i * 2 + 2), 16) || 0;
      return out;
    }
    let n = piece.sequence;
    for (let i = 15; i >= 8 && n > 0; i--) {
      out[i] = n % 256;
      n = Math.floor(n / 256);
    }
    return out;
  };
  const streamProblem = (plan) => {
    if (!plan.pieces.length) return 'В этом списке нет кусков. Выбери качество в строках ниже.';
    if (plan.protectedBy) return 'Ролик защищён сайтом (' + plan.protectedBy + '). Собрать его нельзя.';
    if (!plan.finished) return 'Это прямой эфир: у него нет конца, целиком его не собрать.';
    return null;
  };
  const formatDuration = (seconds) => {
    const total = Math.round(seconds);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const two = (n) => String(n).padStart(2, '0');
    return h ? h + ':' + two(m) + ':' + two(s) : m + ':' + two(s);
  };

  const B =
    'pointer-events:auto;cursor:pointer;border:0;border-radius:8px;padding:8px 12px;color:#e8eaed;background:#1e232b;font:600 13px system-ui,sans-serif';
  const ON = ';background:#3d8bff;color:#fff';
  const GREEN = ';background:#1a7f37;color:#fff';
  const el = (tag, css, text, on) => {
    const node = document.createElement(tag);
    if (css) node.style.cssText = css;
    if (text != null) node.textContent = text;
    if (on) node.onclick = on;
    return node;
  };

  const root = document.createElement('div');
  root.setAttribute('data-ch-media', '1');
  root.style.cssText = 'position:fixed;inset:0;z-index:2147483646;pointer-events:none';
  document.documentElement.appendChild(root);

  const box = el(
    'div',
    'position:fixed;top:24px;right:24px;width:min(560px,92vw);max-height:80vh;display:flex;flex-direction:column;gap:8px;background:#171a1f;color:#e8eaed;border:1px solid #2a3038;border-radius:10px;box-shadow:0 8px 28px rgba(0,0,0,.45);padding:12px;pointer-events:auto;font:13px/1.4 system-ui,sans-serif',
  );
  const bar = el('div', 'display:flex;gap:8px;align-items:center;cursor:move');
  const title = el('div', 'font-weight:600;flex:1', 'Скачать со страницы');
  const close = el('button', B + ';background:#a00;color:#fff', 'Закрыть', () => window.__ch_media.destroy());
  bar.append(title, close);
  const status = el('div', 'color:#9aa0a6;min-height:1.2em', 'Ищу файлы, которые страница уже показала.');
  const note = el('div', 'color:#e6c07b;min-height:0');
  note.setAttribute('data-ch-media-note', '1');
  const tabs = el('div', 'display:flex;gap:6px;flex-wrap:wrap');
  const exts = el('div', 'display:flex;gap:6px;flex-wrap:wrap');
  exts.setAttribute('data-ch-media-exts', '1');
  const views = el('div', 'display:flex;gap:6px;flex-wrap:wrap');
  const list = el('div', 'overflow:auto;flex:1;min-height:120px;display:flex;flex-direction:column;gap:8px');
  const pager = el('div', 'display:flex;gap:6px');
  box.append(bar, status, note, tabs, exts, views, list, pager);
  root.appendChild(box);

  let alive = true;
  let sx = 0;
  let sy = 0;
  let ox = 0;
  let oy = 0;
  let drag = false;
  bar.addEventListener('mousedown', (event) => {
    if (event.target.closest('button')) return;
    drag = true;
    const rect = box.getBoundingClientRect();
    sx = event.clientX;
    sy = event.clientY;
    ox = rect.left;
    oy = rect.top;
  });
  const onDragMove = (event) => {
    if (!drag) return;
    box.style.left = ox + event.clientX - sx + 'px';
    box.style.top = oy + event.clientY - sy + 'px';
    box.style.right = 'auto';
  };
  const onDragEnd = () => {
    drag = false;
  };
  addEventListener('mousemove', onDragMove);
  addEventListener('mouseup', onDragEnd);

  const STORE_KEY = 'ch-media:' + location.host;
  const saved = (() => {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY) || '{}') || {};
    } catch {
      return {};
    }
  })();
  const TABS = [
    ['image', 'Изображения'],
    ['audio', 'Аудио'],
    ['video', 'Видео'],
    ['file', 'Файлы'],
    ['icon', 'Иконки'],
  ];
  const items = new Map();
  let mode = TABS.some(([id]) => id === saved.mode) ? saved.mode : 'image';
  let ext = typeof saved.ext === 'string' ? saved.ext : '';
  const looks = {
    image: ['list', 'tile', 'large'].includes(saved.image) ? saved.image : 'list',
    icon: ['list', 'tile', 'large'].includes(saved.icon) ? saved.icon : 'tile',
  };
  let hideJunk = true;
  let closedSeen = false;
  let page = 0;
  let lastCount = 0;
  const pageSize = 24;
  const player = document.createElement('audio');
  player.preload = 'metadata';
  let playingUrl = '';

  const remember = () => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ mode, ext, image: looks.image, icon: looks.icon }));
    } catch {
      /* private mode can refuse storage */
    }
  };
  const setNote = (text) => {
    note.textContent = text || '';
  };
  const look = () => (mode === 'image' || mode === 'icon' ? looks[mode] : 'list');

  const pieceUrls = new Set();
  const add = (url, extra) => {
    if (!url) return;
    const raw = String(url);
    if (raw.startsWith('data:') || pieceUrls.has(raw)) return;
    if (isClosedSource(raw)) {
      closedSeen = true;
      return;
    }
    let href = '';
    try {
      href = new URL(raw, location.href).href;
    } catch {
      return;
    }
    const kind = (extra && extra.kind) || kindFromUrl(href);
    if (!kind) return;
    const prev = items.get(href) || {
      url: href,
      name: fileNameFromUrl(href, kind),
      size: null,
      type: '',
      kind,
      width: null,
      height: null,
    };
    if (extra) Object.assign(prev, extra, { url: href, kind: extra.kind || prev.kind });
    if (!prev.name) prev.name = fileNameFromUrl(href, kind);
    items.set(href, prev);
  };

  const fromSrcset = (value, kind) => {
    String(value || '')
      .split(',')
      .forEach((part) => {
        const url = part.trim().split(/\s+/)[0];
        if (url) add(url, { kind });
      });
  };

  const scan = () => {
    document.querySelectorAll('img').forEach((img) => {
      if (root.contains(img)) return;
      const width = img.naturalWidth || img.width || null;
      const height = img.naturalHeight || img.height || null;
      add(img.currentSrc || img.src, { kind: 'image', width, height });
      fromSrcset(img.srcset, 'image');
    });
    document.querySelectorAll('audio, video, source').forEach((node) => {
      if (root.contains(node)) return;
      const tag = node.tagName.toLowerCase();
      const kind = tag === 'audio' ? 'audio' : tag === 'video' ? 'video' : kindFromUrl(node.src || '') || null;
      add(node.currentSrc, { kind });
      add(node.src, { kind });
      fromSrcset(node.srcset, kind || 'image');
      if (tag === 'video' && node.videoWidth && !isClosedSource(node.currentSrc || node.src)) {
        add(node.currentSrc || node.src, { kind: 'video', width: node.videoWidth, height: node.videoHeight });
      }
    });
    document.querySelectorAll('track[src]').forEach((node) => add(node.src, { kind: 'file' }));
    document.querySelectorAll('a[href]').forEach((link) => add(link.href));
    document.querySelectorAll('link[rel]').forEach((link) => {
      if (/icon/i.test(link.rel)) add(link.href, { kind: 'icon' });
    });
    if (typeof performance !== 'undefined' && performance.getEntriesByType) {
      performance.getEntriesByType('resource').forEach((entry) => add(entry.name));
    }
  };

  const inTab = (item) => {
    if (mode === 'icon') return item.kind === 'icon' || (item.kind === 'image' && isLikelyJunkImage(item));
    if (mode === 'image') {
      if (item.kind === 'icon') return !hideJunk;
      if (item.kind !== 'image') return false;
      return !(hideJunk && isLikelyJunkImage(item));
    }
    return item.kind === mode;
  };
  const tabRows = () => [...items.values()].filter(inTab);
  const qualitiesUnderStream = (rows) => {
    const present = new Set(rows.map((row) => row.url));
    const kids = new Map();
    const plain = [];
    rows.forEach((row) => {
      if (row.parent && present.has(row.parent)) {
        if (!kids.has(row.parent)) kids.set(row.parent, []);
        kids.get(row.parent).push(row);
      } else {
        plain.push(row);
      }
    });
    const out = [];
    plain.forEach((row) => {
      out.push(row);
      const group = kids.get(row.url);
      if (group) out.push(...group.sort((a, b) => (b.height || 0) - (a.height || 0) || (b.bandwidth || 0) - (a.bandwidth || 0)));
    });
    return out;
  };
  const visible = () => qualitiesUnderStream(filterByExtension(tabRows(), ext));

  const copyText = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };
  const saveBlob = (blob, name) => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  };
  const fetchBest = async (item) => {
    const wanted = item.kind === 'image' || item.kind === 'icon' ? preferLargerImageUrl(item.url) : item.url;
    let address = wanted;
    let response = null;
    try {
      response = await fetch(address);
    } catch {
      response = null;
    }
    if ((!response || !response.ok) && address !== item.url) {
      address = item.url;
      response = await fetch(address);
    }
    if (!response || !response.ok) throw new Error('HTTP ' + (response ? response.status : ''));
    return { response, address };
  };

  const downloadOne = async (item, button) => {
    const previous = button.textContent;
    button.textContent = 'Скачиваю…';
    try {
      const got = await fetchBest(item);
      saveBlob(await got.response.blob(), fileNameFromUrl(got.address, item.name));
      button.textContent = 'Скачано';
    } catch {
      const copied = await copyText(item.url);
      window.open(item.url, '_blank');
      button.textContent = previous;
      setNote(
        'Сайт не отдал файл напрямую. Открыл его в новой вкладке' + (copied ? ', адрес скопирован.' : '.'),
      );
    }
  };

  const ZIP_NAMES = { image: 'images', icon: 'icons', file: 'files' };
  const downloadZip = async (rows, button) => {
    if (!rows.length) {
      setNote('Скачивать нечего.');
      return;
    }
    button.disabled = true;
    const used = new Set();
    const entries = [];
    let missed = 0;
    for (let index = 0; index < rows.length; index++) {
      if (!alive) return;
      setNote('Собираю архив: ' + (index + 1) + ' из ' + rows.length + '.');
      try {
        const got = await fetchBest(rows[index]);
        const data = new Uint8Array(await got.response.arrayBuffer());
        entries.push({ name: uniqueName(fileNameFromUrl(got.address, rows[index].name), used), data });
      } catch {
        missed++;
      }
    }
    button.disabled = false;
    if (!entries.length) {
      setNote('Сайт не отдал ни одного файла. Скачай их по одному.');
      return;
    }
    const host = (location.hostname || 'page').replace(/^www\./, '');
    saveBlob(new Blob([buildStoreZip(entries)], { type: 'application/zip' }), host + '-' + ZIP_NAMES[mode] + '.zip');
    setNote('Архив готов: ' + entries.length + ' файлов.' + (missed ? ' Сайт не отдал: ' + missed + '.' : ''));
  };

  let building = null;
  const fetchBytes = async (url, range) => {
    const init = range ? { headers: { Range: 'bytes=' + range.offset + '-' + (range.offset + range.length - 1) } } : undefined;
    let lastError = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await fetch(url, init);
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return new Uint8Array(await response.arrayBuffer());
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError;
  };
  const keys = new Map();
  const unlockPiece = async (piece, bytes) => {
    if (!piece.key) return bytes;
    const subtle = globalThis.crypto && globalThis.crypto.subtle;
    if (!subtle) throw new Error('no crypto');
    let key = keys.get(piece.key.uri);
    if (!key) {
      key = await subtle.importKey('raw', await fetchBytes(piece.key.uri, null), { name: 'AES-CBC' }, false, ['decrypt']);
      keys.set(piece.key.uri, key);
    }
    return new Uint8Array(await subtle.decrypt({ name: 'AES-CBC', iv: pieceIv(piece) }, key, bytes));
  };
  const streamFileName = (item) => {
    const base = String(document.title || location.hostname || 'stream')
      .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 70)
      .trim();
    return (base || 'stream') + (item.quality ? ' ' + item.quality : '');
  };
  const MIME = { mp4: 'video/mp4', ts: 'video/mp2t', aac: 'audio/aac', mp3: 'audio/mpeg', ac3: 'audio/ac3', ec3: 'audio/eac3' };
  const assemble = async (item) => {
    if (building) {
      setNote('Уже собираю другой ролик. Дождись конца или нажми «Остановить».');
      return;
    }
    let plan = null;
    try {
      const response = await fetch(item.url);
      if (!response.ok) throw new Error('HTTP ' + response.status);
      plan = parseHlsMedia(await response.text(), item.url);
    } catch {
      setNote('Сайт не дал прочитать список кусков. Можно только скопировать адрес.');
      return;
    }
    const problem = streamProblem(plan);
    if (problem) {
      setNote(problem);
      return;
    }
    if (plan.init) pieceUrls.add(plan.init);
    plan.pieces.forEach((piece) => {
      pieceUrls.add(piece.url);
      if (piece.key) pieceUrls.add(piece.key.uri);
    });
    const job = { url: item.url, stop: false };
    building = job;
    paint();
    let bytes = 0;
    setNote('Собираю: 0 из ' + plan.pieces.length + ' кусков, ролик ' + formatDuration(plan.seconds) + '.');
    try {
      const head = plan.init ? [await fetchBytes(plan.init, plan.initRange)] : [];
      head.forEach((part) => (bytes += part.length));
      const results = new Array(plan.pieces.length);
      let next = 0;
      let done = 0;
      const worker = async () => {
        while (!job.stop && alive && next < plan.pieces.length) {
          const index = next++;
          const piece = plan.pieces[index];
          try {
            results[index] = await unlockPiece(piece, await fetchBytes(piece.url, piece.range));
          } catch (error) {
            job.stop = true;
            job.failed = true;
            throw error;
          }
          done++;
          bytes += results[index].length;
          setNote('Собираю: ' + done + ' из ' + plan.pieces.length + ' кусков, ' + formatBytes(bytes) + '.');
        }
      };
      await Promise.all([worker(), worker(), worker()]);
      if (job.stop || !alive) {
        setNote('Сборка остановлена.');
        return;
      }
      saveBlob(
        new Blob([...head, ...results], { type: MIME[plan.ext] || 'application/octet-stream' }),
        streamFileName(item) + '.' + plan.ext,
      );
      const silent =
        item.kind === 'video' &&
        item.parent &&
        [...items.values()].some((other) => other.parent === item.parent && other.kind === 'audio');
      setNote(
        'Готово: ' + formatDuration(plan.seconds) + ', ' + formatBytes(bytes) + '.' +
          (plan.ext === 'ts' ? ' Файл .ts открывают VLC и «Кино и ТВ».' : '') +
          (silent ? ' Если ролик без звука, собери отдельно строку со звуком во вкладке «Аудио».' : ''),
      );
    } catch {
      setNote(job.failed ? 'Сайт перестал отдавать куски. Попробуй ещё раз позже.' : 'Сборка остановлена.');
    } finally {
      if (building === job) building = null;
      paint();
    }
  };

  const paintTabs = () => {
    tabs.replaceChildren();
    TABS.forEach(([id, label]) => {
      tabs.appendChild(
        el('button', B + (mode === id ? ON : ''), label, () => {
          mode = id;
          ext = '';
          page = 0;
          setNote('');
          remember();
          paint();
        }),
      );
    });
    if (mode === 'image') {
      const junk = el('button', B + (hideJunk ? ON : ''), hideJunk ? 'Мелочи скрыты' : 'Показать мелочи', () => {
        hideJunk = !hideJunk;
        page = 0;
        paint();
      });
      junk.title = 'Прячет значки, иконки и крошечные картинки. Нажми ещё раз, если нужный файл пропал.';
      tabs.appendChild(junk);
    }
  };

  const paintExts = () => {
    exts.replaceChildren();
    const found = listExtensions(tabRows());
    if (ext && !found.includes(ext)) ext = '';
    if (found.length < 2) return;
    const pick = (value, label) =>
      el('button', B + (ext === value ? ON : ''), label, () => {
        ext = value;
        page = 0;
        remember();
        paint();
      });
    exts.appendChild(pick('', 'Все'));
    found.forEach((value) => exts.appendChild(pick(value, value)));
  };

  const paintViews = () => {
    views.replaceChildren();
    if (mode === 'image' || mode === 'icon') {
      [
        ['list', 'Списком'],
        ['tile', 'Плитки'],
        ['large', 'Крупно'],
      ].forEach(([id, label]) => {
        views.appendChild(
          el('button', B + (looks[mode] === id ? ON : ''), label, () => {
            looks[mode] = id;
            remember();
            paint();
          }),
        );
      });
    }
    views.appendChild(el('button', B, 'Обновить', () => refresh()));
    if (ZIP_NAMES[mode]) {
      const zip = el('button', B + GREEN, 'Скачать архивом', (event) => downloadZip(visible(), event.currentTarget));
      zip.title = 'Все файлы этой вкладки с учётом фильтра одним архивом .zip.';
      views.appendChild(zip);
    }
  };

  const canGlue = (item) => /\.m3u8(\?|#|$)/i.test(item.url) && !item.master;
  const metaText = (item) => {
    if (item.master) return 'поток, качеств: ' + item.master + ' · выбери строку ниже';
    if (isSegmentedStream(item.url)) {
      const quality = item.quality || videoLabel(item.url, item.width, item.height);
      return canGlue(item)
        ? quality + ' · поток из кусков, «Собрать файл» склеит его'
        : quality + ' · поток из кусков, одним файлом не скачать';
    }
    if (item.kind === 'video') return formatBytes(item.size) + ' · ' + videoLabel(item.url, item.width, item.height);
    if (item.kind === 'file') {
      const kindExt = extensionOf(item.url);
      const label = fileLabel(kindExt);
      const shown = kindExt && kindExt.toUpperCase() !== label ? ' · ' + kindExt.toUpperCase() : '';
      return label + shown + ' · ' + formatBytes(item.size);
    }
    return formatBytes(item.size);
  };

  const rowView = (item) => {
    const current = look();
    const row = el('div', 'display:flex;gap:8px;align-items:center;padding:8px 0;border-top:1px solid #2a3038');
    if ((current === 'tile' || current === 'large') && (item.kind === 'image' || item.kind === 'icon')) {
      row.style.flexDirection = 'column';
      row.style.alignItems = 'stretch';
      row.style.width = current === 'large' ? '100%' : '160px';
      const picture = document.createElement('img');
      picture.src = item.url;
      picture.alt = item.name;
      picture.style.cssText =
        'width:100%;height:' + (current === 'large' ? '220px' : '96px') + ';object-fit:contain;background:#0e0f12;border-radius:8px';
      row.appendChild(picture);
    }
    const info = el('div', 'flex:1;min-width:0');
    const name = el('div', 'white-space:nowrap;overflow:hidden;text-overflow:ellipsis', item.name);
    name.title = item.url;
    info.append(name, el('div', 'color:#9aa0a6', metaText(item)));
    const actions = el('div', 'display:flex;gap:6px;align-items:center');
    if (item.kind === 'audio' && !isSegmentedStream(item.url)) {
      const range = document.createElement('input');
      range.type = 'range';
      range.min = '0';
      range.value = '0';
      range.style.width = '90px';
      const play = el('button', B, 'Проиграть', () => {
        if (playingUrl === item.url && !player.paused) {
          player.pause();
          play.textContent = 'Проиграть';
          return;
        }
        playingUrl = item.url;
        if (player.src !== item.url) player.src = item.url;
        player.play().catch(() => {
          setNote('Этот звук здесь не запускается. Его всё равно можно скачать.');
        });
        play.textContent = 'Пауза';
        player.onloadedmetadata = () => {
          range.max = String(player.duration || 0);
        };
        player.ontimeupdate = () => {
          if (playingUrl === item.url) range.value = String(player.currentTime || 0);
        };
      });
      range.oninput = () => {
        if (playingUrl === item.url) player.currentTime = Number(range.value) || 0;
      };
      actions.append(play, range);
    }
    if (isSegmentedStream(item.url)) {
      if (canGlue(item)) {
        if (building && building.url === item.url) {
          actions.append(
            el('button', B + ';background:#a00;color:#fff', 'Остановить', () => {
              building.stop = true;
            }),
          );
        } else {
          const glue = el('button', B + GREEN, 'Собрать файл', () => assemble(item));
          glue.title = 'Скачает все куски ролика по очереди и склеит в один файл.';
          actions.append(glue);
        }
      }
      actions.append(
        el('button', B, 'Копировать адрес', async () => {
          setNote((await copyText(item.url)) ? 'Адрес потока скопирован.' : 'Не скопировалось: браузер не дал доступ.');
        }),
      );
    } else {
      actions.append(el('button', B + GREEN, 'Скачать', (event) => downloadOne(item, event.currentTarget)));
    }
    row.append(info, actions);
    return row;
  };

  const paint = () => {
    if (!alive) return;
    lastCount = items.size;
    paintTabs();
    paintExts();
    paintViews();
    const rows = visible();
    const pages = Math.max(1, Math.ceil(rows.length / pageSize));
    if (page >= pages) page = pages - 1;
    const slice = rows.slice(page * pageSize, page * pageSize + pageSize);
    let text = rows.length
      ? rows.length + ' файлов. Страница ' + (page + 1) + ' из ' + pages + '.'
      : mode === 'file'
        ? 'Ссылок на документы и архивы не нашлось.'
        : 'Пока пусто. Включи ролик или звук на странице: новые файлы появятся сами.';
    if (closedSeen && (mode === 'video' || mode === 'audio')) {
      text += ' Часть роликов закрыта сайтом: их файл забрать нельзя.';
    }
    status.textContent = text;
    list.replaceChildren();
    const tiles = look() === 'tile';
    list.style.flexDirection = tiles ? 'row' : 'column';
    list.style.flexWrap = tiles ? 'wrap' : 'nowrap';
    slice.forEach((item) => list.appendChild(rowView(item)));
    pager.replaceChildren();
    if (pages > 1) {
      pager.append(
        el('button', B, 'Назад', () => {
          page = Math.max(0, page - 1);
          paint();
        }),
        el('button', B, 'Дальше', () => {
          page = Math.min(pages - 1, page + 1);
          paint();
        }),
      );
    }
  };

  const sizeOne = async (item) => {
    item.checked = true;
    try {
      let response = await fetch(item.url, { method: 'HEAD' });
      let length = response.ok ? response.headers.get('content-length') : null;
      let type = response.headers.get('content-type') || '';
      if (!length) {
        const stop = typeof AbortController !== 'undefined' ? new AbortController() : null;
        response = await fetch(item.url, { headers: { Range: 'bytes=0-0' }, signal: stop ? stop.signal : undefined });
        const range = response.headers.get('content-range');
        if (range && range.includes('/')) length = range.split('/')[1];
        else if (response.status === 200) length = response.headers.get('content-length');
        type = type || response.headers.get('content-type') || '';
        if (stop) stop.abort();
      }
      const bytes = Number(length);
      item.size = length && Number.isFinite(bytes) && bytes > 0 ? bytes : null;
      item.type = type;
      const typed = kindFromType(type);
      if (typed && item.kind === 'image' && typed !== 'image') item.kind = typed;
    } catch {
      item.size = null;
    }
  };

  const fillSizes = async () => {
    const queue = [...items.values()].filter((item) => !item.checked && !isSegmentedStream(item.url));
    if (!queue.length) return;
    const worker = async () => {
      while (queue.length && alive) await sizeOne(queue.shift());
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    paint();
  };

  const expandStreams = async () => {
    const pending = [...items.values()].filter(
      (item) => /\.m3u8(\?|#|$)/i.test(item.url) && !item.expanded && !item.variant,
    );
    for (const item of pending) {
      item.expanded = true;
      try {
        const response = await fetch(item.url);
        if (!response.ok) continue;
        const variants = parseHlsMaster(await response.text(), item.url);
        variants.forEach((variant) =>
          add(variant.url, {
            kind: variant.kind,
            quality: variant.label,
            width: variant.width,
            height: variant.height,
            bandwidth: variant.bandwidth,
            parent: item.url,
            variant: true,
            name: item.name + ' · ' + variant.label,
          }),
        );
        if (variants.length) item.master = variants.length;
      } catch {
        /* the site did not let us read the playlist */
      }
    }
    if (pending.length) paint();
  };

  const refresh = () => {
    scan();
    paint();
    void fillSizes();
    void expandStreams();
  };

  let watchTimer = 0;
  const watchSoon = () => {
    if (!alive) return;
    clearTimeout(watchTimer);
    watchTimer = setTimeout(() => {
      if (!alive) return;
      scan();
      const added = items.size - lastCount;
      if (added > 0) {
        paint();
        setNote('Поймал новые файлы: ' + added + '.');
        void fillSizes();
        void expandStreams();
      }
    }, 600);
  };
  let resources = null;
  try {
    resources = new PerformanceObserver(watchSoon);
    resources.observe({ type: 'resource', buffered: false });
  } catch {
    resources = null;
  }
  let mutations = null;
  if (typeof MutationObserver !== 'undefined') {
    mutations = new MutationObserver((records) => {
      if (records.every((record) => root.contains(record.target))) return;
      watchSoon();
    });
    mutations.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['src', 'srcset', 'href'],
    });
  }
  const onMediaEvent = (event) => {
    if (root.contains(event.target)) return;
    watchSoon();
  };
  document.addEventListener('play', onMediaEvent, true);
  document.addEventListener('loadedmetadata', onMediaEvent, true);

  const onKey = (event) => {
    const esc = event.key === 'Escape' || event.key === 'Esc' || event.code === 'Escape';
    if (!esc) return;
    event.preventDefault();
    event.stopPropagation();
    window.__ch_media.destroy();
  };
  document.addEventListener('keydown', onKey, true);

  window.__ch_media = {
    destroy() {
      alive = false;
      if (building) building.stop = true;
      clearTimeout(watchTimer);
      try {
        player.pause();
      } catch {
        /* some browsers have no media engine in tests */
      }
      resources?.disconnect();
      mutations?.disconnect();
      document.removeEventListener('play', onMediaEvent, true);
      document.removeEventListener('loadedmetadata', onMediaEvent, true);
      document.removeEventListener('keydown', onKey, true);
      removeEventListener('mousemove', onDragMove);
      removeEventListener('mouseup', onDragEnd);
      root.remove();
      delete window.__ch_media;
    },
    _test: {
      kindFromUrl,
      kindFromType,
      fileNameFromUrl,
      formatBytes,
      isLikelyJunkImage,
      preferLargerImageUrl,
      videoLabel,
      extensionOf,
      fileLabel,
      listExtensions,
      filterByExtension,
      isSegmentedStream,
      isClosedSource,
      uniqueName,
      crc32,
      buildStoreZip,
      parseHlsMaster,
      parseHlsMedia,
      pieceIv,
      streamProblem,
      formatDuration,
    },
  };
  refresh();
})();
