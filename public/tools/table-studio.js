(() => {
  /**
   * Shared in-page table editor.
   * window.__CH_Studio.mount(container, { rows, onChange, enablePaste })
   */
  const el = (tag, css, text, on) => {
    const e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text != null) e.textContent = text;
    if (on) e.onclick = on;
    return e;
  };

  const clone = (rows) => rows.map((r) => [...r]);
  const pad = (rows) => {
    const w = Math.max(0, ...rows.map((r) => r.length));
    return rows.map((r) => {
      const c = [...r];
      while (c.length < w) c.push('');
      return c;
    });
  };
  const isAllZeroRow = (row) => {
    if (!row || !row.length) return true;
    let sawNumber = false;
    for (const cell of row) {
      const t = String(cell ?? '').trim();
      if (!t) continue;
      const n = parseRuNumber(t);
      if (n === null) return false;
      sawNumber = true;
      if (n !== 0) return false;
    }
    return sawNumber;
  };
  const removeAllZeroRows = (rows, opts) => {
    const dropEmpty = opts && opts.dropEmpty === true;
    if (!rows.length) return { rows: [], removed: 0 };
    const out = [];
    let removed = 0;
    rows.forEach((row) => {
      const empty = row.every((c) => !String(c ?? '').trim());
      if (empty && dropEmpty) {
        removed += 1;
        return;
      }
      if (isAllZeroRow(row)) {
        removed += 1;
        return;
      }
      out.push([...row]);
    });
    return { rows: out, removed };
  };
  const removeTrailingEmptyRows = (rows, opts) => {
    const hasHeader = opts && opts.hasHeader === true;
    if (!rows.length) return { rows: [], removed: 0 };
    const minKeep = hasHeader ? 1 : 0;
    let end = rows.length;
    while (end > minKeep) {
      const row = rows[end - 1];
      if (row.every((c) => !String(c ?? '').trim())) end -= 1;
      else break;
    }
    return { rows: rows.slice(0, end).map((r) => [...r]), removed: rows.length - end };
  };
  const filterRowsByColumn = (rows, query, col) => {
    const q = String(query || '')
      .trim()
      .toLowerCase();
    const out = [];
    rows.forEach((row, i) => {
      if (!q) {
        out.push(i);
        return;
      }
      if (col == null || col < 0) {
        if (row.some((c) => String(c ?? '').toLowerCase().includes(q))) out.push(i);
        return;
      }
      if (String(row[col] ?? '')
        .toLowerCase()
        .includes(q)) {
        out.push(i);
      }
    });
    return out;
  };
  const uniqueColumnValues = (rows, col, limit) => {
    const max = Math.max(1, Math.floor(Number(limit) || 40));
    const seen = new Set();
    const out = [];
    const cap = Math.max(max, 200);
    (rows || []).some((row) => {
      const v = String((row && row[col]) ?? '').trim();
      if (!v) return false;
      const key = v.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      out.push(v);
      return out.length >= cap;
    });
    out.sort((a, b) => a.localeCompare(b, 'ru', { numeric: true, sensitivity: 'base' }));
    return out.slice(0, max);
  };
  const filterColumnValuesByQuery = (values, query) => {
    const q = String(query || '')
      .trim()
      .toLowerCase();
    if (!q) return (values || []).slice();
    return (values || []).filter((v) => String(v).toLowerCase().includes(q));
  };
  const filterRowsByExactColumn = (rows, col, value) => {
    const want = String(value || '')
      .trim()
      .toLowerCase();
    if (!want || col < 0) return (rows || []).map((_, i) => i);
    const out = [];
    (rows || []).forEach((row, i) => {
      if (
        String((row && row[col]) ?? '')
          .trim()
          .toLowerCase() === want
      ) {
        out.push(i);
      }
    });
    return out;
  };
  const moveColumn = (rows, from, to) => {
    const grid = pad(rows);
    const w = Math.max(0, ...grid.map((r) => r.length));
    if (from < 0 || to < 0 || from >= w || to >= w || from === to) return grid;
    return grid.map((row) => {
      const next = [...row];
      const piece = next.splice(from, 1)[0];
      next.splice(to, 0, piece == null ? '' : piece);
      return next;
    });
  };
  const moveRow = (rows, from, to) => {
    if (from < 0 || to < 0 || from >= rows.length || to >= rows.length || from === to) {
      return clone(rows);
    }
    const next = clone(rows);
    const piece = next.splice(from, 1)[0];
    next.splice(to, 0, piece);
    return next;
  };
  const emptyColumnIndexes = (rows, hasHeader) => {
    const grid = pad(rows);
    if (!grid.length) return [];
    const w = Math.max(0, ...grid.map((r) => r.length));
    const start = hasHeader && grid.length ? 1 : 0;
    const out = [];
    for (let c = 0; c < w; c++) {
      let empty = true;
      for (let r = start; r < grid.length; r++) {
        if (String(grid[r][c] ?? '').trim()) {
          empty = false;
          break;
        }
      }
      if (empty) out.push(c);
    }
    return out;
  };
  const remapSelectionAfterColumnMove = (keys, from, to) => {
    const next = [];
    keys.forEach((key) => {
      const parts = String(key).split(':');
      const r = Number(parts[0]);
      const c = Number(parts[1]);
      if (!Number.isFinite(r) || !Number.isFinite(c)) return;
      let nc = c;
      if (c === from) nc = to;
      else if (from < to && c > from && c <= to) nc = c - 1;
      else if (from > to && c >= to && c < from) nc = c + 1;
      next.push(r + ':' + nc);
    });
    return next;
  };
  const remapHiddenAfterColumnMove = (hidden, from, to) => {
    const out = [];
    hidden.forEach((h) => {
      let n = h;
      if (h === from) n = to;
      else if (from < to && h > from && h <= to) n = h - 1;
      else if (from > to && h >= to && h < from) n = h + 1;
      out.push(n);
    });
    return out;
  };
  const formatSelectionSummary = (stats) => {
    if (!stats.count) {
      return 'Выбрано: 0 · кликни по числам или по номеру столбца — появится сумма';
    }
    const uniq =
      stats.uniqueCount > 0 ? ' · Уникальных: ' + stats.uniqueCount : '';
    if (!stats.numericCount) {
      return 'Выбрано: ' + stats.count + uniq + ' · Сумма: — (среди выбранных нет чисел)';
    }
    const fmt = (n) => n.toLocaleString('ru-RU', { maximumFractionDigits: 6 });
    const avg = stats.avg == null ? '—' : fmt(stats.avg);
    const min = stats.min == null ? '—' : fmt(stats.min);
    const max = stats.max == null ? '—' : fmt(stats.max);
    return (
      'Выбрано: ' +
      stats.count +
      ' · Сумма: ' +
      fmt(stats.sum) +
      ' · Среднее: ' +
      avg +
      ' · Мин: ' +
      min +
      ' · Макс: ' +
      max +
      ' · Чисел: ' +
      stats.numericCount +
      uniq
    );
  };
  const transposeGrid = (rows) => {
    const grid = pad(rows);
    if (!grid.length) return [];
    const w = Math.max(0, ...grid.map((r) => r.length));
    if (!w) return grid.map(() => []);
    const out = [];
    for (let c = 0; c < w; c++) {
      const row = [];
      for (let r = 0; r < grid.length; r++) row.push(String(grid[r][c] ?? ''));
      out.push(row);
    }
    return out;
  };
  const clampColumnWidth = (px) => {
    const n = Math.round(Number(px) || 0);
    if (!Number.isFinite(n)) return 48;
    return Math.max(48, Math.min(480, n));
  };
  const STUDIO_VIRTUAL_FROM = 400;
  const visibleRowWindow = (total, scrollTop, viewHeight, rowHeight, overscan) => {
    const n = Math.max(0, Math.floor(Number(total) || 0));
    const h = Math.max(8, Math.floor(Number(rowHeight) || 36));
    const vh = Math.max(h, Math.floor(Number(viewHeight) || h));
    const over = Math.max(0, Math.floor(Number(overscan) || 0));
    if (n <= STUDIO_VIRTUAL_FROM) {
      return { start: 0, end: n, padTop: 0, padBottom: 0, virtual: false };
    }
    const top = Math.max(0, Number(scrollTop) || 0);
    const start = Math.max(0, Math.floor(top / h) - over);
    const count = Math.ceil(vh / h) + over * 2;
    const end = Math.min(n, start + count);
    return {
      start,
      end,
      padTop: start * h,
      padBottom: Math.max(0, (n - end) * h),
      virtual: true,
    };
  };
  const selectionAsTsv = (rows, keys, hidden) => {
    const cells = [];
    keys.forEach((key) => {
      const parts = String(key).split(':');
      const r = Number(parts[0]);
      const c = Number(parts[1]);
      if (!Number.isFinite(r) || !Number.isFinite(c) || (hidden && hidden.has(c))) return;
      cells.push({ r, c, v: String((rows[r] && rows[r][c]) || '') });
    });
    if (!cells.length) return '';
    const r1 = Math.min.apply(
      null,
      cells.map((x) => x.r),
    );
    const r2 = Math.max.apply(
      null,
      cells.map((x) => x.r),
    );
    const c1 = Math.min.apply(
      null,
      cells.map((x) => x.c),
    );
    const c2 = Math.max.apply(
      null,
      cells.map((x) => x.c),
    );
    const map = new Map(cells.map((x) => [x.r + ':' + x.c, x.v]));
    const lines = [];
    for (let r = r1; r <= r2; r++) {
      const cols = [];
      for (let c = c1; c <= c2; c++) {
        if (hidden && hidden.has(c)) continue;
        cols.push(map.has(r + ':' + c) ? map.get(r + ':' + c) : '');
      }
      lines.push(cols.join('\t'));
    }
    return lines.join('\n');
  };

  const decodeEntities = (raw) =>
    String(raw || '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/\u00a0/g, ' ')
      .trim();

  const parseHtmlTable = (html) => {
    const tableMatch = String(html || '').match(/<table\b[^>]*>([\s\S]*?)<\/table>/i);
    const body = tableMatch ? tableMatch[1] : html;
    const rows = [];
    const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
    let tr;
    while ((tr = trRe.exec(body || ''))) {
      const cells = [];
      const cellRe = /<t[hd]\b[^>]*>([\s\S]*?)<\/t[hd]>/gi;
      let cell;
      while ((cell = cellRe.exec(tr[1] || ''))) cells.push(decodeEntities(cell[1]));
      if (cells.length) rows.push(cells);
    }
    return pad(rows);
  };

  const splitDelimitedLine = (line, sep) => {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (inQuotes) {
        if (ch === '"') {
          if (line[i + 1] === '"') {
            cur += '"';
            i++;
          } else inQuotes = false;
        } else cur += ch;
      } else if (ch === '"') inQuotes = true;
      else if (ch === sep) {
        out.push(cur);
        cur = '';
      } else cur += ch;
    }
    out.push(cur);
    return out.map((c) => c.trim());
  };

  const parseDelimited = (text, sep) => {
    const lines = String(text || '')
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .filter((l) => l.length);
    return pad(lines.map((l) => splitDelimitedLine(l, sep)));
  };

  const guessCsvSep = (text) => {
    const sample = text.split(/\r?\n/).slice(0, 5).join('\n');
    const semis = (sample.match(/;/g) || []).length;
    const commas = (sample.match(/,/g) || []).length;
    return semis >= commas ? ';' : ',';
  };

  const looksLikeHtml = (s) => /<table\b/i.test(s) || /<tr\b/i.test(s);

  const isPercentText = (raw) => /^\s*-?[\d\s]+(?:[.,]\d+)?\s*%\s*$/.test(String(raw || ''));
  const looksLikeImageUrl = (text) => {
    const t = String(text || '').trim();
    if (!/^https?:\/\//i.test(t)) return false;
    if (/\.(jpe?g|png|webp|gif|avif|bmp)(\?|#|$)/i.test(t)) return true;
    if (/\/(image|images|img|photo|photos|thumb|thumbs|media|cdn)\//i.test(t)) return true;
    return false;
  };
  const MAX_EMBED_IMAGES = 40;
  const MAX_THUMB_EDGE = 96;
  const MAX_SOURCE_BYTES = 2500000;
  const uniqueImageUrls = (rows, limit) => {
    const cap = limit == null ? MAX_EMBED_IMAGES : limit;
    const seen = new Set();
    const out = [];
    (rows || []).forEach((row) => {
      (row || []).forEach((cell) => {
        const url = String(cell || '').trim();
        if (!looksLikeImageUrl(url) || seen.has(url)) return;
        seen.add(url);
        out.push(url);
      });
    });
    return out.slice(0, cap);
  };
  const sniffImage = (b) => {
    if (b.length > 24 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) {
      const view = new DataView(b.buffer, b.byteOffset, b.byteLength);
      return { ext: 'png', width: view.getUint32(16), height: view.getUint32(20) };
    }
    if (b.length > 10 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) {
      return { ext: 'gif', width: b[6] | (b[7] << 8), height: b[8] | (b[9] << 8) };
    }
    if (b.length > 4 && b[0] === 0xff && b[1] === 0xd8) {
      let at = 2;
      while (at + 9 < b.length) {
        if (b[at] !== 0xff) {
          at++;
          continue;
        }
        const marker = b[at + 1];
        const size = (b[at + 2] << 8) | b[at + 3];
        if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
          return { ext: 'jpeg', height: (b[at + 5] << 8) | b[at + 6], width: (b[at + 7] << 8) | b[at + 8] };
        }
        at += 2 + size;
      }
    }
    return null;
  };
  const bytesToDataUrl = (bytes) => {
    const kind = sniffImage(bytes);
    if (!kind) return null;
    const mime = kind.ext === 'png' ? 'image/png' : kind.ext === 'gif' ? 'image/gif' : 'image/jpeg';
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return 'data:' + mime + ';base64,' + btoa(binary);
  };
  const shrinkToThumb = (src) =>
    new Promise((resolve) => {
      const picture = new Image();
      picture.onload = () => {
        try {
          const scale = Math.min(1, MAX_THUMB_EDGE / Math.max(picture.width || 1, picture.height || 1));
          const w = Math.max(1, Math.round((picture.width || 1) * scale));
          const h = Math.max(1, Math.round((picture.height || 1) * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(null);
            return;
          }
          ctx.drawImage(picture, 0, 0, w, h);
          resolve(canvas.toDataURL('image/jpeg', 0.82));
        } catch {
          resolve(null);
        }
      };
      picture.onerror = () => resolve(null);
      picture.crossOrigin = 'anonymous';
      picture.src = src;
    });
  const fetchThumbDataUrl = async (url) => {
    try {
      const response = await fetch(url, {
        credentials: 'include',
        referrer: location.href,
      });
      if (!response.ok) return shrinkToThumb(url);
      const buf = new Uint8Array(await response.arrayBuffer());
      if (buf.length > MAX_SOURCE_BYTES) return shrinkToThumb(url);
      const direct = bytesToDataUrl(buf);
      if (direct && buf.length < 80_000) return direct;
      const blobUrl = URL.createObjectURL(new Blob([buf]));
      try {
        const thumb = await shrinkToThumb(blobUrl);
        return thumb || direct;
      } finally {
        URL.revokeObjectURL(blobUrl);
      }
    } catch {
      return shrinkToThumb(url);
    }
  };
  const toExcelHtmlWithImages = (rows, thumbs) => {
    const map = thumbs || {};
    const esc = (s) =>
      String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    const body = rows
      .map(
        (r) =>
          '<tr>' +
          r
            .map((c) => {
              const raw = String(c);
              if (looksLikeImageUrl(raw)) {
                const data = map[raw];
                if (data) {
                  return (
                    '<td style="text-align:center;vertical-align:middle">' +
                    '<img src="' +
                    data +
                    '" width="64" height="64" alt=""><br>' +
                    '<a href="' +
                    esc(raw) +
                    '">Открыть</a></td>'
                  );
                }
                return '<td><a href="' + esc(raw) + '">' + esc(raw) + '</a></td>';
              }
              if (isPercentText(c)) return '<td>' + esc(c) + '</td>';
              const n = parseRuNumber(c);
              if (n !== null) return '<td>' + n + '</td>';
              return '<td style="mso-number-format:\'\\@\'">' + esc(c) + '</td>';
            })
            .join('') +
          '</tr>',
      )
      .join('');
    return '<html><head><meta charset="utf-8"></head><body><table border="1">' + body + '</table></body></html>';
  };
  const safeDownloadName = (title, fallback = 'файл') => {
    const clean = String(title || '')
      .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 60)
      .trim();
    return clean || fallback;
  };
  const excelStamp = (when = new Date()) => {
    const pad = (n) => String(n).padStart(2, '0');
    return (
      when.getFullYear() +
      pad(when.getMonth() + 1) +
      pad(when.getDate()) +
      '-' +
      pad(when.getHours()) +
      pad(when.getMinutes())
    );
  };
  const excelFileName = (title, opts = {}) => {
    const base = safeDownloadName(title, opts.fallback || 'таблица');
    const ext = String(opts.ext || 'xlsx').replace(/^\./, '');
    return base + '_' + excelStamp(opts.when) + '.' + ext;
  };
  const pageExcelName = (fallback, ext) =>
    excelFileName(typeof document !== 'undefined' ? document.title : '', { fallback, ext });

  const downloadExcelWithImages = async (rows, onProgress) => {
    const urls = uniqueImageUrls(rows);
    const thumbs = {};
    let done = 0;
    let missed = 0;
    for (const url of urls) {
      if (onProgress) onProgress(done, urls.length);
      const data = await fetchThumbDataUrl(url);
      if (data) thumbs[url] = data;
      else missed++;
      done++;
      if (onProgress) onProgress(done, urls.length);
    }
    const html = toExcelHtmlWithImages(rows, thumbs);
    const a = document.createElement('a');
    const blobUrl = URL.createObjectURL(new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel' }));
    a.href = blobUrl;
    a.download = pageExcelName('таблица_фото', 'xls');
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(blobUrl);
    return { total: urls.length, embedded: Object.keys(thumbs).length, missed };
  };
  const parseRuNumber = (raw) => {
    const s = String(raw || '').trim();
    if (!s || s === '—' || s === '-' || s === '–' || isPercentText(s)) return null;
    let body = s.replace(/^(от|from|≈|~)\s+/i, '');
    const cleanAmount = (piece) => {
      const cleaned = piece
        .replace(/[\s\u00a0]/g, '')
        .replace(/[₽$€£%]/g, '')
        .replace(/руб\.?|р\.|usd|eur|gbp|долл\.?/gi, '')
        .replace(/,/g, '.');
      if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
      const n = Number(cleaned);
      return Number.isFinite(n) ? n : null;
    };
    const range = /^(\d[\d\s\u00a0.,]*)\s*[–—−-]\s*(\d[\d\s\u00a0.,]*)/.exec(body);
    if (range) {
      const left = cleanAmount(range[1]);
      const right = cleanAmount(range[2]);
      if (left != null && right != null) return Math.min(left, right);
    }
    return cleanAmount(body);
  };
  const looksLikeKeepAsText = (raw) => {
    const t = String(raw ?? '').trim();
    if (!t) return false;
    if (/^0\d{3,}$/.test(t)) return true;
    if (/^\d{10,}$/.test(t)) return true;
    if (/^\+?\d[\d\s\-().]{8,}\d$/.test(t) && t.replace(/\D/g, '').length >= 10) return true;
    if (/[A-Za-zА-Яа-я]/.test(t) && /\d/.test(t) && !/[₽$€]/.test(t) && t.length <= 32) {
      if (/^[\wА-Яа-я][\wА-Яа-я.\-/]{2,}$/i.test(t) && !/\s/.test(t)) return true;
    }
    return false;
  };

  const compactNumericCell = (raw) => {
    const n = parseRuNumber(raw);
    if (n === null) return raw;
    if (Number.isInteger(n)) {
      if (!Number.isSafeInteger(n)) return String(raw ?? '').trim();
      return String(n);
    }
    const s = String(n);
    if (!/[eE]/.test(s)) return s;
    return n.toFixed(10).replace(/\.?0+$/, '');
  };

  const compactNumericGrid = (input) => {
    let changed = 0;
    const rows = input.map((row) =>
      row.map((cell) => {
        const c = compactNumericCell(cell);
        if (c !== cell) changed++;
        return c;
      }),
    );
    return { rows, changed };
  };

  const parseClipboard = (input) => {
    const html = String(input?.html || '').trim();
    const text = String(input?.text || '')
      .replace(/^\uFEFF/, '')
      .trim();
    if (html && looksLikeHtml(html)) {
      const rows = parseHtmlTable(html);
      if (rows.length) return { rows, format: 'html' };
    }
    if (text && looksLikeHtml(text)) {
      const rows = parseHtmlTable(text);
      if (rows.length) return { rows, format: 'html' };
    }
    if (!text) return { rows: [], format: 'empty' };
    if (text.includes('\t')) return { rows: parseDelimited(text, '\t'), format: 'tsv' };
    if (/[;,]/.test(text) && text.includes('\n')) {
      return { rows: parseDelimited(text, guessCsvSep(text)), format: 'csv' };
    }
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    return {
      rows: pad(lines.map((l) => [l.trim()])),
      format: text.includes('\n') ? 'tsv' : 'empty',
    };
  };

  const readClipboard = async () => {
    const out = { text: '', html: '' };
    try {
      if (navigator.clipboard?.read) {
        const items = await navigator.clipboard.read();
        for (const item of items) {
          if (item.types.includes('text/html')) {
            out.html = await (await item.getType('text/html')).text();
          }
          if (item.types.includes('text/plain')) {
            out.text = await (await item.getType('text/plain')).text();
          }
        }
        return out;
      }
    } catch (_) {}
    if (navigator.clipboard?.readText) out.text = await navigator.clipboard.readText();
    return out;
  };

  const loadXlsx = async (toolsBase) => {
    if (window.XLSX?.utils) return window.XLSX;
    const base =
      toolsBase ||
      window.__CH_BASE__ ||
      new URL('tools/', location.href).href;
    const candidates = [
      new URL('../vendor/xlsx.full.min.js', base).href,
      new URL('vendor/xlsx.full.min.js', base).href,
    ];
    if (window.__CH_EXT_VENDOR__) {
      try {
        candidates.unshift(new URL('xlsx.full.min.js', window.__CH_EXT_VENDOR__).href);
      } catch {
        /* ignore */
      }
    }
    for (const src of candidates) {
      try {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = src;
          s.onload = resolve;
          s.onerror = () => reject(new Error('xlsx load fail'));
          document.head.appendChild(s);
        });
        if (window.XLSX?.utils) return window.XLSX;
      } catch (_) {}
    }
    return null;
  };

  const downloadXlsx = async (rows, toolsBase) => {
    const XLSX = await loadXlsx(toolsBase);
    if (!XLSX) return false;
    const aoa = rows.map((row) =>
      row.map((cell) => {
        const raw = String(cell);
        if (isPercentText(raw) || looksLikeKeepAsText(raw)) return raw;
        const n = parseRuNumber(raw);
        return n === null ? raw : n;
      }),
    );
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    const encode =
      XLSX.utils.encode_cell ||
      ((addr) => {
        let c = addr.c;
        let col = '';
        do {
          col = String.fromCharCode(65 + (c % 26)) + col;
          c = Math.floor(c / 26) - 1;
        } while (c >= 0);
        return col + String(addr.r + 1);
      });
    rows.forEach((row, r) => {
      row.forEach((cell, c) => {
        const raw = String(cell);
        if (!looksLikeImageUrl(raw)) return;
        const ref = encode({ r, c });
        if (ws[ref]) ws[ref].l = { Target: raw, Tooltip: 'Открыть фото' };
      });
    });
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([buf], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    });
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.href = url;
    a.download = pageExcelName('таблица', 'xlsx');
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return true;
  };

  const downloadCsvFile = (rows, fallback = 'таблица') => {
    const list = Array.isArray(rows) ? rows : [];
    if (!list.length) return false;
    const text = list
      .map((r) =>
        (r || []).map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(';'),
      )
      .join('\n');
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }));
    a.href = url;
    a.download = pageExcelName(fallback, 'csv');
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return true;
  };

  const escapeMarkdownCell = (text) =>
    String(text || '')
      .replace(/\r\n|\r|\n/g, ' ')
      .replace(/\|/g, '\\|')
      .trim();
  const tableToMarkdown = (rows) => {
    const list = (rows || []).filter((row) => Array.isArray(row));
    if (!list.length) return '';
    const width = Math.max.apply(
      null,
      list.map((row) => row.length).concat([1]),
    );
    const pad = (row) => {
      const out = (row || []).map((cell) => escapeMarkdownCell(String(cell)));
      while (out.length < width) out.push('');
      return out;
    };
    const lines = list.map(pad);
    const header = lines[0];
    const body = lines.slice(1);
    const sep = header.map(() => '---');
    const fmt = (cells) => '| ' + cells.join(' | ') + ' |';
    return [fmt(header), fmt(sep)].concat(body.map(fmt)).join('\n') + '\n';
  };
  const downloadMarkdownFile = (rows, fallback = 'таблица') => {
    const list = Array.isArray(rows) ? rows : [];
    if (!list.length) return false;
    const text = tableToMarkdown(list);
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/markdown;charset=utf-8' }));
    a.href = url;
    a.download = pageExcelName(fallback, 'md');
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return true;
  };

  const tableToPlainText = (rows) => {
    const list = (rows || []).filter((row) => Array.isArray(row));
    if (!list.length) return '';
    const width = Math.max.apply(
      null,
      list.map((row) => row.length).concat([1]),
    );
    return (
      list
        .map((row) => {
          const cells = (row || []).map((cell) =>
            String(cell || '')
              .replace(/\r\n|\r|\n/g, ' ')
              .trim(),
          );
          while (cells.length < width) cells.push('');
          return cells.join('\t');
        })
        .join('\n') + '\n'
    );
  };
  const downloadPlainTextFile = (rows, fallback = 'таблица') => {
    const list = Array.isArray(rows) ? rows : [];
    if (!list.length) return false;
    const text = tableToPlainText(list);
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    a.href = url;
    a.download = pageExcelName(fallback, 'txt');
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return true;
  };

  const escapeHtmlText = (text) =>
    String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  const tableToHtmlClean = (rows) => {
    const list = (rows || []).filter((row) => Array.isArray(row));
    if (!list.length) return '';
    const width = Math.max.apply(
      null,
      list.map((row) => row.length).concat([1]),
    );
    const pad = (row) => {
      const out = (row || []).map((cell) => String(cell));
      while (out.length < width) out.push('');
      return out;
    };
    const header = pad(list[0]);
    const body = list.slice(1).map(pad);
    const headHtml = header.map((cell) => '<th>' + escapeHtmlText(cell) + '</th>').join('');
    const bodyHtml = body
      .map(
        (row) =>
          '<tr>' + row.map((cell) => '<td>' + escapeHtmlText(cell) + '</td>').join('') + '</tr>',
      )
      .join('');
    return (
      '<!DOCTYPE html>\n<html lang="ru">\n<head>\n<meta charset="utf-8">\n' +
      '<title>Таблица</title>\n' +
      '<style>body{font:14px/1.4 system-ui,sans-serif;margin:1em}' +
      'table{border-collapse:collapse;width:100%}th,td{border:1px solid #999;padding:6px 10px;text-align:left}' +
      'th{background:#f3f3f3}</style>\n</head>\n<body>\n<table>\n' +
      '<thead><tr>' +
      headHtml +
      '</tr></thead>\n' +
      (bodyHtml ? '<tbody>' + bodyHtml + '</tbody>\n' : '') +
      '</table>\n</body>\n</html>\n'
    );
  };
  const downloadHtmlFile = (rows, fallback = 'таблица') => {
    const list = Array.isArray(rows) ? rows : [];
    if (!list.length) return false;
    const text = tableToHtmlClean(list);
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob([text], { type: 'text/html;charset=utf-8' }));
    a.href = url;
    a.download = pageExcelName(fallback, 'html');
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return true;
  };

  const downloadXlsxBook = async (sheets, toolsBase) => {
    const XLSX = await loadXlsx(toolsBase);
    if (!XLSX) return false;
    const wb = XLSX.utils.book_new();
    (sheets || []).forEach((sheet, i) => {
      const rows = sheet.rows || [];
      const aoa = rows.map((row) =>
        row.map((cell) => {
          const raw = String(cell);
          if (isPercentText(raw) || looksLikeKeepAsText(raw)) return raw;
          const n = parseRuNumber(raw);
          return n === null ? raw : n;
        }),
      );
      const ws = XLSX.utils.aoa_to_sheet(aoa.length ? aoa : [['']]);
      const name = String(sheet.name || 'Лист ' + (i + 1)).slice(0, 31);
      XLSX.utils.book_append_sheet(wb, ws, name);
    });
    const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const a = document.createElement('a');
    const url = URL.createObjectURL(
      new Blob([buf], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      }),
    );
    a.href = url;
    a.download = pageExcelName('таблицы', 'xlsx');
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return true;
  };

  function mount(container, opts) {
    const sourceRows = clone(pad(opts.rows || []));
    let allRows = sourceRows.map((row) => row.map((cell) => compactNumericCell(cell)));
    let plainNumbers = true;
    let filterQuery = '';
    let filterCol = -1; // -1 = all columns
    let exactFilterCol = -1;
    let exactFilterValue = '';
    let hideEmpty = false;
    const selected = new Set();
    const onChange = opts.onChange || (() => {});
    const maxRows = opts.maxRows || 500;
    const enablePaste = opts.enablePaste !== false;
    const onPasteInfo = opts.onPasteInfo || (() => {});
    const toolsBase = opts.toolsBase || window.__CH_BASE__;
    const hiddenCols = new Set();
    let fileVisibleOnly = true;
    let showLimit = maxRows;
    let headerOn = false;
    let headerRow = null;
    let stickyHead = true;
    const colWidths = new Map();
    let dragAnchor = null;
    let dragged = false;
    let colMovedByDrag = false;
    let suppressClickToggle = false;
    const history = [];
    let exported = false;
    const snapshot = () => ({
      rows: clone(allRows),
      headerOn,
      headerRow: headerRow ? [...headerRow] : null,
      hidden: [...hiddenCols],
      selected: [...selected],
      showLimit,
      fileVisibleOnly,
      stickyHead,
      widths: [...colWidths.entries()],
      filterQuery,
      filterCol,
      exactFilterCol,
      exactFilterValue,
    });
    const pushHist = () => {
      history.push(snapshot());
      if (history.length > 50) history.shift();
    };
    const colCount = () => Math.max(0, ...allRows.map((r) => r.length), headerRow ? headerRow.length : 0);

    const wrap = el(
      'div',
      'display:flex;flex-direction:column;gap:8px;height:100%;min-height:0',
    );
    const firstTip = (() => {
      const key = 'ch-first-tip:table-studio';
      try {
        if (localStorage.getItem(key)) return null;
        localStorage.setItem(key, '1');
      } catch {
        if (window.__ch_tip_studio) return null;
        window.__ch_tip_studio = 1;
      }
      return 'Правь таблицу здесь, потом «Скачать Excel». «Шаг назад» или Ctrl+Z — отменить. Esc — закрыть редактор.';
    })();
    const hint = el(
      'div',
      'font-size:12px;color:#9aa0a6',
      firstTip ||
        'Зажми левую кнопку и протяни по клеткам — выделение. Под номером столбца: скрыть или удалить. Двойной клик — правка.',
    );
    const DUP_BG = '#3d3420';
    const SEL_BG = '#1a3a5c';
    const rowFingerprint = (row) =>
      row
        .map((c) => String(c ?? '').trim().replace(/\s+/g, ' ').toLowerCase())
        .filter(Boolean)
        .join('\t');
    const findDuplicateIndexes = (rows, hasHeader) => {
      const start = hasHeader && rows.length ? 1 : 0;
      const seen = new Set();
      const indexes = [];
      for (let i = start; i < rows.length; i++) {
        const fp = rowFingerprint(rows[i] || []);
        if (!fp) continue;
        if (seen.has(fp)) indexes.push(i);
        else seen.add(fp);
      }
      return indexes;
    };
    const paintCellBg = (node, on) => {
      if (on) {
        node.style.background = SEL_BG;
        return;
      }
      const parts = String(node.dataset.k || '').split(':');
      const r = Number(parts[0]);
      node.style.background = Number.isFinite(r) && node.dataset.dup === '1' ? DUP_BG : '';
    };
    const tools = el('div', 'display:flex;gap:6px;flex-wrap:wrap;align-items:center');
    const filterRow = el('div', 'display:flex;gap:6px;flex-wrap:wrap;align-items:center');
    const searchBox = document.createElement('input');
    searchBox.type = 'search';
    searchBox.placeholder = 'Поиск по таблице…';
    searchBox.setAttribute('aria-label', 'Поиск по таблице');
    searchBox.style.cssText =
      'flex:1;min-width:140px;max-width:240px;box-sizing:border-box;border:1px solid #2a3038;border-radius:8px;background:#0e0f12;color:#e8eaed;padding:6px 10px;font:13px system-ui,sans-serif';
    searchBox.value = filterQuery;
    searchBox.addEventListener('input', () => {
      filterQuery = searchBox.value || '';
      if (filterQuery.trim()) clearExactFilter();
      render();
      updateSumLine();
    });
    const filterColSelect = document.createElement('select');
    filterColSelect.setAttribute('aria-label', 'Столбец для поиска');
    filterColSelect.title = 'Искать во всей таблице или только в одном столбце';
    filterColSelect.style.cssText =
      'max-width:140px;box-sizing:border-box;border:1px solid #2a3038;border-radius:8px;background:#0e0f12;color:#e8eaed;padding:6px 8px;font:13px system-ui,sans-serif';
    const refreshFilterColOptions = () => {
      const prev = filterCol;
      const cols = colCount();
      filterColSelect.replaceChildren();
      const allOpt = document.createElement('option');
      allOpt.value = '-1';
      allOpt.textContent = 'Все столбцы';
      filterColSelect.appendChild(allOpt);
      for (let c = 0; c < cols; c++) {
        if (hiddenCols.has(c)) continue;
        const opt = document.createElement('option');
        opt.value = String(c);
        const label =
          (headerOn && headerRow && String(headerRow[c] || '').trim()) || 'Столбец ' + (c + 1);
        opt.textContent = String(label).slice(0, 24);
        filterColSelect.appendChild(opt);
      }
      const still = [...filterColSelect.options].some((o) => o.value === String(prev));
      filterCol = still ? prev : -1;
      filterColSelect.value = String(filterCol);
    };
    filterColSelect.addEventListener('change', () => {
      filterCol = Number(filterColSelect.value);
      if (!Number.isFinite(filterCol)) filterCol = -1;
      render();
      updateSumLine();
    });
    const sumLine = el(
      'div',
      'font-size:13px;color:#9aa0a6;min-height:1.4em;font-weight:600',
      'Выбрано: 0 · кликни по числам — появится сумма',
    );
    const scroller = el(
      'div',
      'flex:1;overflow:auto;border:1px solid #2a3038;background:#0e0f12;border-radius:8px;min-height:120px',
    );

    const getView = () => {
      let list = allRows.map((row, allIndex) => ({ row, allIndex }));
      if (hideEmpty) list = list.filter((x) => x.row.some((c) => String(c).trim()));
      if (exactFilterCol >= 0 && exactFilterValue) {
        const keep = new Set(filterRowsByExactColumn(allRows, exactFilterCol, exactFilterValue));
        list = list.filter((x) => keep.has(x.allIndex));
      } else if (filterQuery.trim()) {
        const keep = new Set(filterRowsByColumn(allRows, filterQuery, filterCol < 0 ? null : filterCol));
        list = list.filter((x) => keep.has(x.allIndex));
      }
      return list;
    };
    const clearExactFilter = () => {
      exactFilterCol = -1;
      exactFilterValue = '';
    };
    let columnFilterMenu = null;
    const closeColumnFilterMenu = () => {
      if (columnFilterMenu) {
        columnFilterMenu.remove();
        columnFilterMenu = null;
      }
    };
    const applyExactFilter = (col, value) => {
      const next = String(value || '').trim();
      if (!next) {
        clearExactFilter();
      } else {
        exactFilterCol = col;
        exactFilterValue = next;
        filterQuery = '';
        searchBox.value = '';
        filterCol = col;
        filterColSelect.value = String(col);
      }
      closeColumnFilterMenu();
      render();
      updateSumLine();
      sumLine.style.color = '#3dd68c';
      sumLine.textContent = next
        ? 'Фильтр: «' + next + '» · строк на экране: ' + getView().length
        : 'Фильтр столбца снят';
    };
    const openColumnFilterMenu = (col, values, anchor) => {
      closeColumnFilterMenu();
      const menu = el(
        'div',
        'position:absolute;z-index:5;min-width:180px;max-width:260px;max-height:280px;overflow:auto;' +
          'background:#1e232b;border:1px solid #2a3038;border-radius:8px;padding:6px;box-shadow:0 8px 24px rgba(0,0,0,.5)',
      );
      menu.setAttribute('data-ch-col-filter', '1');
      const list = el('div', '');
      const addItem = (host, label, value, active) => {
        const b = el(
          'button',
          'display:block;width:100%;text-align:left;border:0;border-radius:6px;padding:6px 8px;margin:0 0 2px;' +
            'cursor:pointer;font:13px system-ui;color:#e8eaed;background:' +
            (active ? '#3d8bff' : 'transparent'),
          label,
          (ev) => {
            ev.stopPropagation();
            applyExactFilter(col, value);
          },
        );
        b.type = 'button';
        host.appendChild(b);
      };
      const paintList = (query) => {
        list.replaceChildren();
        addItem(list, 'Все значения', '', exactFilterCol !== col || !exactFilterValue);
        const shown = filterColumnValuesByQuery(values, query);
        if (!shown.length) {
          const empty = el('div', 'padding:6px 8px;font:12px system-ui;color:#9aa0a6', 'Нет такого значения');
          list.appendChild(empty);
          return;
        }
        shown.forEach((v) =>
          addItem(
            list,
            v,
            v,
            exactFilterCol === col && exactFilterValue.toLowerCase() === v.toLowerCase(),
          ),
        );
      };
      const search = document.createElement('input');
      search.type = 'search';
      search.placeholder = 'Найти в списке…';
      search.setAttribute('aria-label', 'Найти значение в фильтре столбца');
      search.style.cssText =
        'width:100%;box-sizing:border-box;margin:0 0 6px;border:1px solid #2a3038;border-radius:6px;' +
        'background:#0e0f12;color:#e8eaed;padding:6px 8px;font:13px system-ui,sans-serif';
      search.addEventListener('input', () => paintList(search.value));
      search.addEventListener('mousedown', (ev) => ev.stopPropagation());
      menu.append(search, list);
      paintList('');
      const host = scroller.parentElement || container;
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      const rect = anchor.getBoundingClientRect();
      const hostRect = host.getBoundingClientRect();
      menu.style.left = Math.max(8, rect.left - hostRect.left) + 'px';
      menu.style.top = Math.max(8, rect.bottom - hostRect.top + 4) + 'px';
      host.appendChild(menu);
      columnFilterMenu = menu;
      const onDoc = (ev) => {
        if (menu.contains(ev.target) || anchor.contains(ev.target)) return;
        closeColumnFilterMenu();
        document.removeEventListener('mousedown', onDoc, true);
      };
      setTimeout(() => document.addEventListener('mousedown', onDoc, true), 0);
    };

    const emit = () => onChange(clone(allRows));

    const updateSumLine = () => {
      let count = 0;
      let sum = 0;
      let numericCount = 0;
      let min = null;
      let max = null;
      const unique = new Set();
      const visibleIdx = new Set(getView().map((x) => x.allIndex));
      for (const key of selected) {
        const [rs, cs] = key.split(':');
        const r = Number(rs);
        const c = Number(cs);
        if (!visibleIdx.has(r) || hiddenCols.has(c)) continue;
        count++;
        const raw = String(allRows[r]?.[c] ?? '');
        const text = raw.trim().replace(/\s+/g, ' ').toLowerCase();
        if (text) unique.add(text);
        const n = parseRuNumber(raw);
        if (n === null) continue;
        sum += n;
        numericCount++;
        if (min === null || n < min) min = n;
        if (max === null || n > max) max = n;
      }
      const viewLen = getView().length;
      const shown = Math.min(showLimit, viewLen);
      const trunc =
        viewLen > STUDIO_VIRTUAL_FROM
          ? ` · ${viewLen} строк — крути список, рисуем видимое`
          : viewLen > shown
            ? ` · Показаны ${shown} из ${viewLen}`
            : '';
      const stats = {
        count,
        sum,
        numericCount,
        avg: numericCount ? sum / numericCount : null,
        min,
        max,
        uniqueCount: unique.size,
      };
      if (!count) {
        sumLine.style.color = '#9aa0a6';
        sumLine.textContent = trunc
          ? 'Выбрано: 0 · кликни по числам или по номеру столбца' + trunc
          : formatSelectionSummary(stats);
        return;
      }
      sumLine.style.color = '#3dd68c';
      sumLine.textContent = formatSelectionSummary(stats) + trunc;
    };

    const applyColumnMove = (from, to) => {
      if (from === to || from < 0 || to < 0) return;
      pushHist();
      allRows = moveColumn(allRows, from, to);
      if (headerRow) {
        const piece = headerRow.splice(from, 1)[0];
        headerRow.splice(to, 0, piece == null ? '' : piece);
      }
      const nextHidden = remapHiddenAfterColumnMove([...hiddenCols], from, to);
      hiddenCols.clear();
      nextHidden.forEach((h) => hiddenCols.add(h));
      const nextSel = remapSelectionAfterColumnMove([...selected], from, to);
      selected.clear();
      nextSel.forEach((k) => selected.add(k));
      emit();
      render();
    };

    const applyRowMove = (from, to) => {
      if (from === to || from < 0 || to < 0) return;
      pushHist();
      allRows = moveRow(allRows, from, to);
      const nextSel = [];
      selected.forEach((k) => {
        const parts = String(k).split(':');
        const r = Number(parts[0]);
        const c = Number(parts[1]);
        if (!Number.isFinite(r) || !Number.isFinite(c)) return;
        let nr = r;
        if (r === from) nr = to;
        else if (from < to && r > from && r <= to) nr = r - 1;
        else if (from > to && r >= to && r < from) nr = r + 1;
        nextSel.push(nr + ':' + c);
      });
      selected.clear();
      nextSel.forEach((k) => selected.add(k));
      emit();
      render();
    };

    const applyAll = (next, info) => {
      allRows = pad(clone(next || []));
      selected.clear();
      emit();
      if (info) onPasteInfo(info);
      render();
    };

    const ingestClipboard = async (evt) => {
      let payload = { text: '', html: '' };
      if (evt?.clipboardData) {
        payload.html = evt.clipboardData.getData('text/html') || '';
        payload.text = evt.clipboardData.getData('text/plain') || '';
      } else payload = await readClipboard();
      const parsed = parseClipboard(payload);
      if (!parsed.rows.length) {
        onPasteInfo({ ok: false, message: 'В буфере нет таблицы' });
        return false;
      }
      applyAll(parsed.rows, {
        ok: true,
        format: parsed.format,
        message: `Вставлено: ${parsed.rows.length} стр.`,
      });
      return true;
    };

    const toolBtn = (label, title, kind, onClick) => {
      const b = el('button', '', label, (e) => {
        e.preventDefault();
        onClick();
      });
      b.type = 'button';
      b.className =
        kind === 'on' || kind === 'primary'
          ? 'ch-btn ch-btn-primary'
          : kind === 'success'
            ? 'ch-btn ch-btn-success'
            : 'ch-btn';
      b.title = title;
      return b;
    };
    const setToolOn = (b, on) => {
      b.className = on ? 'ch-btn ch-btn-primary' : 'ch-btn';
    };

    const emptyBtn = toolBtn('Только непустые', 'Скрыть пустые строки', '', () => {
      hideEmpty = !hideEmpty;
      emptyBtn.textContent = hideEmpty ? 'Пустые строки скрыты' : 'Только непустые';
      setToolOn(emptyBtn, hideEmpty);
      render();
    });
    const stickyBtn = toolBtn('Шапка закреплена', 'Шапка остаётся сверху при прокрутке', 'on', () => {
      stickyHead = !stickyHead;
      stickyBtn.textContent = stickyHead ? 'Шапка закреплена' : 'Шапка обычная';
      setToolOn(stickyBtn, stickyHead);
      render();
    });
    const showHiddenBtn = toolBtn(
      'Показать скрытые',
      'Вернуть столбцы, которые спрятали кнопкой «Скрыть»',
      '',
      () => {
        if (!hiddenCols.size) {
          sumLine.style.color = '#9aa0a6';
          sumLine.textContent = 'Скрытых столбцов нет';
          return;
        }
        pushHist();
        const n = hiddenCols.size;
        hiddenCols.clear();
        render();
        sumLine.style.color = '#3dd68c';
        sumLine.textContent = 'Вернул столбцов: ' + n;
      },
    );
    filterRow.append(
      searchBox,
      filterColSelect,
      emptyBtn,
      stickyBtn,
      showHiddenBtn,
      toolBtn('Убрать пустые в конце', 'Удалить только пустые строки снизу, середину не трогать', '', () => {
        pushHist();
        const { rows, removed } = removeTrailingEmptyRows(allRows, {
          hasHeader: headerOn,
        });
        allRows = pad(rows);
        selected.clear();
        emit();
        render();
        sumLine.style.color = removed ? '#3dd68c' : '#9aa0a6';
        sumLine.textContent = removed
          ? 'Убрал пустых строк в конце: ' + removed
          : 'В конце пустых строк нет';
      }),
      toolBtn('Строки ↔ столбцы', 'Поменять строки и столбцы местами', '', () => {
        pushHist();
        allRows = transposeGrid(allRows);
        if (headerOn && headerRow) {
          allRows = [headerRow, ...allRows];
          headerOn = false;
          headerRow = null;
          headerBtn.textContent = 'Первая строка — заголовки';
          setToolOn(headerBtn, false);
        }
        hiddenCols.clear();
        colWidths.clear();
        selected.clear();
        emit();
        render();
        sumLine.style.color = '#3dd68c';
        sumLine.textContent = 'Строки и столбцы поменяли местами';
      }),
      toolBtn('Убрать нули', 'Удалить строки, где все числа — нули', '', () => {
        pushHist();
        const { rows, removed } = removeAllZeroRows(allRows, { dropEmpty: false });
        allRows = pad(rows);
        selected.clear();
        emit();
        render();
        sumLine.style.color = removed ? '#3dd68c' : '#9aa0a6';
        sumLine.textContent = removed
          ? 'Убрал строк с нулями: ' + removed
          : 'Строк с нулями не нашлось';
      }),
      toolBtn('Скрыть пустые столбцы', 'Спрятать столбцы без данных', '', () => {
        const empties = emptyColumnIndexes(allRows, headerOn);
        if (!empties.length) {
          sumLine.style.color = '#9aa0a6';
          sumLine.textContent = 'Пустых столбцов нет';
          return;
        }
        pushHist();
        empties.forEach((c) => hiddenCols.add(c));
        render();
        sumLine.style.color = '#3dd68c';
        sumLine.textContent = 'Скрыл пустых столбцов: ' + empties.length;
      }),
      toolBtn('Выделить всё', 'Все видимые ячейки на экране', '', () => {
        const view = getView().slice(0, showLimit);
        const cols = colCount();
        selected.clear();
        view.forEach(({ allIndex }) => {
          for (let c = 0; c < cols; c++) {
            if (!hiddenCols.has(c)) selected.add(allIndex + ':' + c);
          }
        });
        updateSumLine();
        render();
      }),
      toolBtn('Снять выделение', 'Очистить выбор ячеек', '', () => {
        selected.clear();
        updateSumLine();
        render();
      }),
      toolBtn('Копировать выделенное', 'Как для Excel (табуляция)', '', async () => {
        const text = selectionAsTsv(allRows, [...selected], hiddenCols);
        if (!text) {
          sumLine.style.color = '#9aa0a6';
          sumLine.textContent = 'Сначала выдели ячейки';
          return;
        }
        try {
          await navigator.clipboard.writeText(text);
          sumLine.style.color = '#3dd68c';
          sumLine.textContent = 'Скопировано — вставь в Excel';
        } catch {
          sumLine.style.color = '#f07178';
          sumLine.textContent = 'Браузер не дал доступ к буферу';
        }
      }),
    );

    const visibleOnlyBtn = toolBtn(
      'В файл только то, что видно',
      'Фильтр и спрятанные столбцы',
      'on',
      () => {
        fileVisibleOnly = !fileVisibleOnly;
        visibleOnlyBtn.textContent = fileVisibleOnly
          ? 'В файл только то, что видно'
          : 'В файл вся таблица';
        setToolOn(visibleOnlyBtn, fileVisibleOnly);
      },
    );
    tools.append(
      visibleOnlyBtn,
      toolBtn(
        'Числа без пробелов',
        'Убирает пробелы в суммах. Нажми ещё раз — вернуть как на странице.',
        'on',
        () => {
          pushHist();
          plainNumbers = !plainNumbers;
          if (plainNumbers) {
            allRows = allRows.map((row) => row.map((cell) => compactNumericCell(cell)));
          } else {
            allRows = allRows.map((row, ri) =>
              row.map((cell, ci) => {
                const src = sourceRows[ri]?.[ci];
                if (src != null && compactNumericCell(src) === cell) return src;
                return cell;
              }),
            );
          }
          const btn = [...tools.querySelectorAll('button')].find((b) =>
            /пробел|как на странице/i.test(b.textContent || ''),
          );
          if (btn) {
            btn.textContent = plainNumbers ? 'Числа без пробелов' : 'Числа как на странице';
            setToolOn(btn, plainNumbers);
          }
          emit();
          render();
        },
      ),
      toolBtn('Шаг назад', 'До 50 шагов · Ctrl+Z', '', () => undoStep()),
      toolBtn('Показать ещё', 'Следующие 500 строк', '', () => {
        showLimit += maxRows;
        render();
      }),
    );
    let undoStep = () => false;

    const headerBtn = toolBtn('Первая строка — заголовки', 'Не включает само', '', () => {
      if (!headerOn) {
        if (!allRows.length) return;
        pushHist();
        headerRow = [...(allRows[0] || [])];
        allRows = allRows.slice(1);
        headerOn = true;
      } else {
        pushHist();
        allRows = [headerRow || [], ...allRows];
        headerOn = false;
        headerRow = null;
      }
      headerBtn.textContent = headerOn ? 'Строка заголовков есть' : 'Первая строка — заголовки';
      setToolOn(headerBtn, headerOn);
      emit();
      render();
    });
    tools.append(headerBtn);

    undoStep = () => {
      const prev = history.pop();
      if (!prev) {
        sumLine.textContent = 'Шагов назад больше нет';
        return false;
      }
      allRows = prev.rows;
      headerOn = prev.headerOn;
      headerRow = prev.headerRow;
      hiddenCols.clear();
      prev.hidden.forEach((c) => hiddenCols.add(c));
      selected.clear();
      prev.selected.forEach((k) => selected.add(k));
      showLimit = prev.showLimit;
      fileVisibleOnly = prev.fileVisibleOnly;
      if (typeof prev.stickyHead === 'boolean') {
        stickyHead = prev.stickyHead;
        stickyBtn.textContent = stickyHead ? 'Шапка закреплена' : 'Шапка обычная';
        setToolOn(stickyBtn, stickyHead);
      }
      colWidths.clear();
      if (prev.widths) prev.widths.forEach(([c, w]) => colWidths.set(c, w));
        if (typeof prev.filterQuery === 'string') {
          filterQuery = prev.filterQuery;
          searchBox.value = filterQuery;
        }
        if (typeof prev.filterCol === 'number') filterCol = prev.filterCol;
        if (typeof prev.exactFilterCol === 'number') exactFilterCol = prev.exactFilterCol;
        if (typeof prev.exactFilterValue === 'string') exactFilterValue = prev.exactFilterValue;
      visibleOnlyBtn.textContent = fileVisibleOnly
        ? 'В файл только то, что видно'
        : 'В файл вся таблица';
      setToolOn(visibleOnlyBtn, fileVisibleOnly);
      headerBtn.textContent = headerOn ? 'Строка заголовков есть' : 'Первая строка — заголовки';
      setToolOn(headerBtn, headerOn);
      emit();
      render();
      return true;
    };
    const onUndoKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key !== 'z' && e.key !== 'Z') return;
      const t = e.target;
      if (t && (t.isContentEditable || t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      e.preventDefault();
      e.stopPropagation();
      undoStep();
    };
    document.addEventListener('keydown', onUndoKey, true);

    const render = () => {
      allRows = pad(allRows);
      refreshFilterColOptions();
      showHiddenBtn.textContent = hiddenCols.size
        ? 'Показать скрытые (' + hiddenCols.size + ')'
        : 'Показать скрытые';
      setToolOn(showHiddenBtn, hiddenCols.size > 0);
      const view = getView();
      const win = visibleRowWindow(
        view.length,
        scroller.scrollTop,
        scroller.clientHeight || 320,
        36,
        10,
      );
      const slice =
        win.virtual || view.length > showLimit
          ? view.slice(win.virtual ? win.start : 0, win.virtual ? win.end : Math.min(showLimit, view.length))
          : view;
      const headerLooks =
        !headerOn &&
        allRows.length > 1 &&
        (allRows[0] || []).some((c) => String(c).trim()) &&
        !(allRows[0] || []).some((c) => parseRuNumber(String(c)) !== null);
      const dupSet = new Set(findDuplicateIndexes(allRows, headerOn || headerLooks));
      hint.textContent =
        (firstTip ? firstTip + ' · ' : '') +
        'Клик по столбцу выделяет его. Правый край заголовка меняет ширину. Двойной клик — правка. Строку можно удалить.' +
        (dupSet.size ? ' Повтор строк — тёмный фон (не удаляем сами).' : '');
      const table = el(
        'table',
        'border-collapse:separate;border-spacing:0;font:12px/1.35 system-ui,sans-serif;color:#e8eaed;width:max-content;min-width:100%;user-select:none',
      );
      const thead = el('thead');
      const head = el('tr');
      const cornerTh = el(
        'th',
        'border:1px solid #2a3038;padding:4px 6px;background:#1e232b;width:44px' +
          (stickyHead ? ';position:sticky;top:0;left:0;z-index:3' : ''),
        '',
      );
      head.appendChild(cornerTh);
      const cols = colCount();
      for (let c = 0; c < cols; c++) {
        if (hiddenCols.has(c)) continue;
        const th = el(
          'th',
          'border:1px solid #2a3038;padding:4px 6px;background:#1e232b;color:#9aa0a6;font-weight:600;cursor:pointer;position:relative' +
            (stickyHead ? ';position:sticky;top:0;z-index:2' : ''),
          headerOn && headerRow ? headerRow[c] || String(c + 1) : String(c + 1),
        );
        if (colWidths.has(c)) {
          const w = clampColumnWidth(colWidths.get(c));
          th.style.width = w + 'px';
          th.style.minWidth = w + 'px';
          th.style.maxWidth = w + 'px';
        }
        th.title = 'Клик — выделить столбец. Правый край — ширина.';
        th.onclick = () => {
          if (colMovedByDrag) {
            colMovedByDrag = false;
            return;
          }
          const view = getView().slice(0, showLimit);
          const keys = view.map((x) => x.allIndex + ':' + c);
          const allOn = keys.every((k) => selected.has(k));
          keys.forEach((k) => (allOn ? selected.delete(k) : selected.add(k)));
          updateSumLine();
          render();
        };
        const grip = el(
          'div',
          'position:absolute;top:0;right:0;width:6px;height:100%;cursor:col-resize;background:transparent',
        );
        grip.title = 'Тяни — ширина столбца';
        grip.addEventListener('mousedown', (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          const startX = ev.clientX;
          const startW = colWidths.has(c)
            ? clampColumnWidth(colWidths.get(c))
            : Math.max(72, Math.round(th.getBoundingClientRect().width));
          const onMove = (e) => {
            const next = clampColumnWidth(startW + (e.clientX - startX));
            colWidths.set(c, next);
            th.style.width = next + 'px';
            th.style.minWidth = next + 'px';
            th.style.maxWidth = next + 'px';
            scroller.querySelectorAll('td[data-col="' + c + '"]').forEach((td) => {
              td.style.width = next + 'px';
              td.style.minWidth = next + 'px';
              td.style.maxWidth = next + 'px';
            });
          };
          const onUp = () => {
            document.removeEventListener('mousemove', onMove, true);
            document.removeEventListener('mouseup', onUp, true);
          };
          document.addEventListener('mousemove', onMove, true);
          document.addEventListener('mouseup', onUp, true);
        });
        th.appendChild(grip);
        const actions = el('div', 'display:flex;gap:4px;margin-top:4px;flex-wrap:wrap');
        const tiny = (label, title, bg, onClick) => {
          const b = el(
            'button',
            'border:0;background:' +
              bg +
              ';color:#fff;border-radius:4px;cursor:pointer;font:600 11px system-ui;padding:2px 6px',
            label,
            (e) => {
              e.stopPropagation();
              onClick();
            },
          );
          b.title = title;
          return b;
        };
        const visibleCols = [];
        for (let i = 0; i < cols; i++) if (!hiddenCols.has(i)) visibleCols.push(i);
        const pos = visibleCols.indexOf(c);
        const leftTarget = pos > 0 ? visibleCols[pos - 1] : -1;
        const rightTarget = pos >= 0 && pos < visibleCols.length - 1 ? visibleCols[pos + 1] : -1;
        const filterActive = exactFilterCol === c && exactFilterValue;
        actions.append(
          tiny('Удалить', 'Удалить столбец совсем', '#6b3030', () => {
            pushHist();
            allRows = allRows.map((row) => row.filter((_, i) => i !== c));
            if (headerRow) headerRow = headerRow.filter((_, i) => i !== c);
            const nextHidden = new Set();
            hiddenCols.forEach((h) => {
              if (h < c) nextHidden.add(h);
              else if (h > c) nextHidden.add(h - 1);
            });
            hiddenCols.clear();
            nextHidden.forEach((h) => hiddenCols.add(h));
            const nextWidths = new Map();
            colWidths.forEach((w, h) => {
              if (h === c) return;
              nextWidths.set(h > c ? h - 1 : h, w);
            });
            colWidths.clear();
            nextWidths.forEach((w, h) => colWidths.set(h, w));
            const nextSel = [];
            selected.forEach((k) => {
              const [rs, cs] = k.split(':');
              const ci = Number(cs);
              if (ci === c) return;
              nextSel.push(rs + ':' + (ci > c ? ci - 1 : ci));
            });
            selected.clear();
            nextSel.forEach((k) => selected.add(k));
            emit();
            render();
          }),
        );
        th.append(actions);
        head.appendChild(th);
      }
      thead.appendChild(head);
      table.appendChild(thead);

      const spacer = (px) => {
        if (!px) return;
        const tr = el('tr');
        const td = el('td');
        td.colSpan = Math.max(1, cols - hiddenCols.size + 1);
        td.style.cssText = 'height:' + px + 'px;padding:0;border:0;line-height:0';
        td.setAttribute('data-ch-virt-pad', '1');
        tr.appendChild(td);
        table.appendChild(tr);
      };
      spacer(win.virtual ? win.padTop : 0);
      slice.forEach(({ row, allIndex }) => {
        const tr = el('tr');
        const rowTools = el('div', 'display:flex;flex-direction:column;gap:2px;align-items:center');
        const upB = el(
          'button',
          'border:0;background:#3a414c;color:#fff;border-radius:4px;cursor:pointer;font:600 10px system-ui;padding:1px 5px',
          '↑',
          (e) => {
            e.stopPropagation();
            if (allIndex <= 0) return;
            applyRowMove(allIndex, allIndex - 1);
          },
        );
        upB.title = 'Строка выше';
        upB.disabled = allIndex <= 0;
        const downB = el(
          'button',
          'border:0;background:#3a414c;color:#fff;border-radius:4px;cursor:pointer;font:600 10px system-ui;padding:1px 5px',
          '↓',
          (e) => {
            e.stopPropagation();
            if (allIndex >= allRows.length - 1) return;
            applyRowMove(allIndex, allIndex + 1);
          },
        );
        downB.title = 'Строка ниже';
        downB.disabled = allIndex >= allRows.length - 1;
        const del = el(
          'button',
          'border:0;background:transparent;color:#f07178;cursor:pointer;font:600 12px system-ui;padding:2px 6px',
          '✕',
          (e) => {
            e.stopPropagation();
            pushHist();
            const beforeSel = [...selected];
            allRows = allRows.filter((_, i) => i !== allIndex);
            const remapped = [];
            for (const k of beforeSel) {
              const parts = k.split(':');
              const r = Number(parts[0]);
              const c = Number(parts[1]);
              if (!Number.isFinite(r) || !Number.isFinite(c)) continue;
              if (r === allIndex) continue;
              remapped.push(r > allIndex ? r - 1 + ':' + c : k);
            }
            selected.clear();
            remapped.forEach((k) => selected.add(k));
            emit();
            render();
          },
        );
        del.title = 'Удалить строку';
        const selRow = el(
          'button',
          'border:0;background:#2a3038;color:#e8eaed;border-radius:4px;cursor:pointer;font:600 10px system-ui;padding:1px 5px',
          '≡',
          (e) => {
            e.stopPropagation();
            const colsN = colCount();
            const keys = [];
            for (let c = 0; c < colsN; c++) {
              if (!hiddenCols.has(c)) keys.push(allIndex + ':' + c);
            }
            const allOn = keys.length && keys.every((k) => selected.has(k));
            keys.forEach((k) => (allOn ? selected.delete(k) : selected.add(k)));
            updateSumLine();
            render();
          },
        );
        selRow.title = 'Выделить всю строку';
        rowTools.append(del);
        const tdDel = el(
          'td',
          'border:1px solid #2a3038;text-align:center;vertical-align:middle' +
            (stickyHead ? ';position:sticky;left:0;background:#0e0f12;z-index:1' : ''),
        );
        tdDel.appendChild(rowTools);
        tr.appendChild(tdDel);

        row.forEach((cell, ci) => {
          if (hiddenCols.has(ci)) return;
          const key = allIndex + ':' + ci;
          const isSel = selected.has(key);
          const isDup = dupSet.has(allIndex);
          const td = el(
            'td',
            'border:1px solid #2a3038;padding:4px 6px;vertical-align:top;min-width:72px;outline:none;cursor:pointer;' +
              (isSel ? 'background:' + SEL_BG + ';' : isDup ? 'background:' + DUP_BG + ';' : ''),
          );
          td.spellcheck = false;
          td.dataset.k = key;
          td.dataset.col = String(ci);
          if (colWidths.has(ci)) {
            const w = clampColumnWidth(colWidths.get(ci));
            td.style.width = w + 'px';
            td.style.minWidth = w + 'px';
            td.style.maxWidth = w + 'px';
          }
          if (isDup) td.dataset.dup = '1';
          const pic = looksLikeImageUrl(cell);
          if (pic) {
            td.dataset.raw = String(cell);
            const wrap = el('div', 'display:flex;flex-direction:column;gap:4px;align-items:flex-start');
            const picture = document.createElement('img');
            picture.src = String(cell);
            picture.alt = '';
            picture.referrerPolicy = 'no-referrer';
            picture.style.cssText =
              'max-width:72px;max-height:72px;object-fit:contain;border-radius:4px;background:#0e0f12;display:block';
            picture.addEventListener('error', () => {
              picture.style.display = 'none';
            });
            const link = document.createElement('a');
            link.href = String(cell);
            link.target = '_blank';
            link.rel = 'noopener noreferrer';
            link.textContent = 'Открыть';
            link.style.cssText = 'color:#8ab4f8;font-size:12px;text-decoration:none';
            link.addEventListener('click', (ev) => ev.stopPropagation());
            wrap.append(picture, link);
            td.appendChild(wrap);
          } else {
            td.textContent = cell;
          }
          const isEditing = () => td.getAttribute('contenteditable') === 'true';
          td.addEventListener('mousedown', (ev) => {
            if (ev.button !== 0 || isEditing()) return;
            if (ev.target && ev.target.closest && ev.target.closest('a')) return;
            dragAnchor = { r: allIndex, c: ci };
            dragged = false;
            if (!ev.shiftKey) {
              selected.clear();
              selected.add(allIndex + ':' + ci);
              suppressClickToggle = true;
              updateSumLine();
              scroller.querySelectorAll('td[data-k]').forEach((cell) => {
                paintCellBg(cell, selected.has(cell.dataset.k || ''));
              });
            }
          });
          const selectTo = (r, c) => {
            if (!dragAnchor) return;
            const r1 = Math.min(dragAnchor.r, r);
            const r2 = Math.max(dragAnchor.r, r);
            const c1 = Math.min(dragAnchor.c, c);
            const c2 = Math.max(dragAnchor.c, c);
            if (r1 !== r2 || c1 !== c2) dragged = true;
            selected.clear();
            for (let rr = r1; rr <= r2; rr++) {
              for (let cc = c1; cc <= c2; cc++) {
                if (!hiddenCols.has(cc)) selected.add(rr + ':' + cc);
              }
            }
            updateSumLine();
            scroller.querySelectorAll('td[data-k]').forEach((cell) => {
              paintCellBg(cell, selected.has(cell.dataset.k || ''));
            });
          };
          td.addEventListener('mouseenter', (ev) => {
            if (!dragAnchor || (ev.buttons & 1) === 0) return;
            selectTo(allIndex, ci);
          });
          td.addEventListener('click', (ev) => {
            if (isEditing()) return;
            if (dragged) {
              dragged = false;
              suppressClickToggle = false;
              ev.preventDefault();
              return;
            }
            if (suppressClickToggle) {
              suppressClickToggle = false;
              ev.preventDefault();
              return;
            }
            ev.preventDefault();
            if (selected.has(key)) {
              selected.delete(key);
              paintCellBg(td, false);
            } else {
              selected.add(key);
              paintCellBg(td, true);
            }
            updateSumLine();
          });
          td.addEventListener('dblclick', (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            if (td.dataset.raw) {
              td.replaceChildren();
              td.textContent = td.dataset.raw;
            }
            td.setAttribute('contenteditable', 'true');
            td.focus();
          });
          td.addEventListener('blur', () => {
            if (!isEditing()) return;
            td.removeAttribute('contenteditable');
            const v = td.textContent || '';
            if (allRows[allIndex][ci] === v) return;
            pushHist();
            allRows[allIndex][ci] = v;
            emit();
            render();
          });
          td.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter') {
              ev.preventDefault();
              td.blur();
            }
          });
          tr.appendChild(td);
        });
        table.appendChild(tr);
      });
      spacer(win.virtual ? win.padBottom : 0);
      const keepScroll = scroller.scrollTop;
      scroller.replaceChildren(table);
      scroller.scrollTop = keepScroll;
      updateSumLine();
    };

    const onDragMove = (ev) => {
      if (!dragAnchor || (ev.buttons & 1) === 0) return;
      const hit = document.elementFromPoint(ev.clientX, ev.clientY);
      const cell = hit && hit.closest ? hit.closest('td[data-k]') : null;
      if (!cell || !cell.dataset.k) return;
      const parts = cell.dataset.k.split(':');
      const r = Number(parts[0]);
      const c = Number(parts[1]);
      const r1 = Math.min(dragAnchor.r, r);
      const r2 = Math.max(dragAnchor.r, r);
      const c1 = Math.min(dragAnchor.c, c);
      const c2 = Math.max(dragAnchor.c, c);
      if (r1 !== r2 || c1 !== c2) dragged = true;
      for (let rr = r1; rr <= r2; rr++) {
        for (let cc = c1; cc <= c2; cc++) {
          if (!hiddenCols.has(cc)) selected.add(rr + ':' + cc);
        }
      }
      updateSumLine();
      scroller.querySelectorAll('td[data-k]').forEach((node) => {
        paintCellBg(node, selected.has(node.dataset.k || ''));
      });
    };
    const stopDrag = () => {
      dragAnchor = null;
    };
    document.addEventListener('mousemove', onDragMove, true);
    document.addEventListener('mouseup', stopDrag, true);

    const exportRows = () => {
      const visible = fileVisibleOnly ? new Set(getView().map((x) => x.allIndex)) : null;
      const body = allRows
        .filter((_, i) => !visible || visible.has(i))
        .map((row) => row.filter((_, c) => !hiddenCols.has(c)));
      if (headerOn && headerRow) {
        const head = headerRow.filter((_, c) => !hiddenCols.has(c));
        return [head, ...body];
      }
      return body;
    };

    wrap.replaceChildren(hint, sumLine, scroller);
    container.replaceChildren(wrap);
    let virtTick = 0;
    scroller.addEventListener('scroll', () => {
      if (getView().length <= STUDIO_VIRTUAL_FROM) return;
      if (virtTick) return;
      virtTick = setTimeout(() => {
        virtTick = 0;
        render();
      }, 40);
    });
    render();
    if (allRows.length > 1) {
      const head = allRows[0] || [];
      const next = allRows[1] || [];
      const filled = head.filter((c) => String(c).trim()).length;
      const numbersInHead = head.filter((c) => parseRuNumber(c) !== null).length;
      const textish = head.filter((c) => String(c).trim() && parseRuNumber(c) === null).length;
      const nums = next.filter((c) => parseRuNumber(c) !== null).length;
      if (!numbersInHead && filled && textish >= Math.ceil(filled * 0.5) && nums >= 1) {
        sumLine.textContent =
          (sumLine.textContent ? sumLine.textContent + ' · ' : '') +
          'Похоже, первая строка — названия столбцов. Включи «Первая строка — заголовки», если так.';
      }
    }

    return {
      getRows: () => clone(allRows),
      getExportRows: exportRows,
      isDirty: () => history.length > 0,
      needsExportWarn: () => history.length > 0 && !exported,
      markExported: () => {
        exported = true;
      },
      setRows: (next) => applyAll(next),
      downloadXlsx: async () => {
        const ok = await downloadXlsx(exportRows(), toolsBase);
        if (ok) exported = true;
        return ok;
      },
      downloadCsv: () => {
        const ok = downloadCsvFile(exportRows(), 'таблица');
        if (ok) exported = true;
        return ok;
      },
      downloadMarkdown: () => {
        const ok = downloadMarkdownFile(exportRows(), 'таблица');
        if (ok) exported = true;
        return ok;
      },
      downloadPlainText: () => {
        const ok = downloadPlainTextFile(exportRows(), 'таблица');
        if (ok) exported = true;
        return ok;
      },
      downloadHtml: () => {
        const ok = downloadHtmlFile(exportRows(), 'таблица');
        if (ok) exported = true;
        return ok;
      },
      undo: () => undoStep(),
      destroy: () => {
        closeColumnFilterMenu();
        document.removeEventListener('keydown', onUndoKey, true);
        document.removeEventListener('mousemove', onDragMove, true);
        document.removeEventListener('mouseup', stopDrag, true);
        container.replaceChildren();
      },
    };
  }

  window.__CH_Studio = {
    mount,
    visibleRowWindow,
    STUDIO_VIRTUAL_FROM,
    uniqueColumnValues,
    filterColumnValuesByQuery,
    filterRowsByExactColumn,
    parseClipboard,
    parseHtmlTable,
    loadXlsx,
    downloadXlsx,
    downloadXlsxBook,
    downloadCsvFile,
    downloadMarkdownFile,
    tableToMarkdown,
    downloadPlainTextFile,
    tableToPlainText,
    downloadHtmlFile,
    tableToHtmlClean,
    downloadExcelWithImages,
    excelFileName,
    safeDownloadName,
    uniqueImageUrls,
    toExcelHtmlWithImages,
    toTsv: (rows) => rows.map((r) => r.join('\t')).join('\n'),
    toCsv: (rows, sep) => {
      const s = sep || ';';
      return rows
        .map((r) => r.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(s))
        .join('\n');
    },
    compactNumericGrid,
    toExcelHtml: (rows) => {
      const esc = (s) =>
        String(s)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      const body = rows
        .map(
          (r) =>
            '<tr>' +
            r
              .map((c) => {
                const raw = String(c);
                if (looksLikeImageUrl(raw)) return `<td><a href="${esc(raw)}">${esc(raw)}</a></td>`;
                if (isPercentText(c)) return `<td>${esc(c)}</td>`;
                const n = parseRuNumber(c);
                if (n !== null) return `<td>${n}</td>`;
                return `<td style="mso-number-format:'\\@'">${esc(c)}</td>`;
              })
              .join('') +
            '</tr>',
        )
        .join('');
      return `<html><head><meta charset="utf-8"></head><body><table border="1">${body}</table></body></html>`;
    },
  };
})();

