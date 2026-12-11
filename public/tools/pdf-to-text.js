(() => {
  window.__tx?.destroy?.();
  window.__tp?.destroy?.();
  window.__cards?.destroy?.();
  window.__ch_shot?.destroy?.();
  window.__pdf?.destroy?.();

  const toolsBase =
    window.__CH_BASE__ ||
    (document.currentScript && document.currentScript.src
      ? document.currentScript.src.replace(/[^/]*$/, '')
      : new URL('tools/', location.href).href);

  const el = (tag, css, text, on) => {
    const e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text != null) e.textContent = text;
    if (on) e.onclick = on;
    return e;
  };
  const B =
    'pointer-events:auto;cursor:pointer;border:0;border-radius:6px;padding:8px 10px;color:#fff;background:#333;font:600 13px sans-serif';

  const filterGlyphs = (items, region) => {
    const list = items.filter((item) => String(item.text || '').trim());
    if (!region) return list;
    const x1 = Math.min(region.x1, region.x2);
    const x2 = Math.max(region.x1, region.x2);
    const y1 = Math.min(region.y1, region.y2);
    const y2 = Math.max(region.y1, region.y2);
    return list.filter((item) => {
      const cx = item.x + item.w / 2;
      const cy = item.y + item.h / 2;
      return cx >= x1 && cx <= x2 && cy >= y1 && cy <= y2;
    });
  };
  const lineTol = (items) => {
    const heights = items.map((item) => item.h || 8).sort((a, b) => a - b);
    return Math.max(2, heights[Math.floor(heights.length / 2)] * 0.6);
  };
  const wordGap = (parts) => {
    const heights = parts.map((item) => item.h || 8).sort((a, b) => a - b);
    const height = heights[Math.floor(heights.length / 2)] || 8;
    return Math.max(1.2, height * 0.22);
  };
  const linesOf = (items) => {
    const tol = lineTol(items);
    const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x);
    const lines = [];
    sorted.forEach((item) => {
      const last = lines[lines.length - 1];
      if (last && Math.abs(last.y - item.y) <= tol) last.parts.push(item);
      else lines.push({ y: item.y, parts: [item] });
    });
    return lines.map((line) => line.parts.sort((a, b) => a.x - b.x));
  };
  const joinParts = (parts, spaceGap) => {
    let out = '';
    let lastRight = -1;
    parts.forEach((part) => {
      const gap = lastRight < 0 ? 0 : part.x - lastRight;
      if (out && gap > spaceGap) out += ' ';
      out += part.text;
      lastRight = part.x + Math.max(part.w, 0);
    });
    return out.replace(/[ \t]+/g, ' ').trim();
  };
  const glyphsToPlainText = (items) => {
    const list = items.filter((item) => String(item.text || '').trim());
    if (!list.length) return '';
    return linesOf(list)
      .map((parts) => joinParts(parts, wordGap(parts)))
      .filter(Boolean)
      .join('\n');
  };
  const glyphsToGrid = (items) => {
    const list = items.filter((item) => String(item.text || '').trim());
    if (!list.length) return [];
    const rows = linesOf(list).map((parts) => {
      const cells = [];
      let bucket = [];
      let lastRight = -1;
      const cellGap = Math.max(12, lineTol(parts) * 3);
      const flush = () => {
        const text = joinParts(bucket, wordGap(bucket.length ? bucket : parts));
        if (text) cells.push(text);
        bucket = [];
      };
      parts.forEach((part) => {
        if (lastRight >= 0 && part.x - lastRight > cellGap) flush();
        bucket.push(part);
        lastRight = part.x + Math.max(part.w, 0);
      });
      flush();
      return cells;
    });
    const width = Math.max(0, ...rows.map((row) => row.length));
    return rows.map((row) => {
      const next = [...row];
      while (next.length < width) next.push('');
      return next;
    });
  };
  const looksLikeId = (text) => {
    const t = String(text || '').trim();
    if (!t || t.length > 64) return false;
    if (/^-?\d+([.,]\d+)?$/.test(t.replace(/\s/g, ''))) return false;
    return (
      /^[A-ZА-Я]{1,6}[-_]\d[\w.-]*$/i.test(t) ||
      /^[A-Z]{2,}[-_]\d[\w.-]*$/i.test(t) ||
      /^PJ[-_][\w.-]+$/i.test(t) ||
      /^[A-ZА-Я]{2,8}\d{2,8}([.-][\w.-]+)?$/i.test(t) ||
      (/^\d{2,}([-_]\d+){1,4}$/.test(t) && t.length <= 32)
    );
  };
  const looksLikeTitle = (text) => {
    const t = String(text || '').trim();
    if (!t || looksLikeId(t) || /^-?\d+([.,]\d+)?$/.test(t.replace(/\s/g, ''))) return false;
    return t.length >= 3 && /[A-Za-zА-Яа-я]/.test(t);
  };
  const smartTableRows = (items) => {
    let rows = glyphsToGrid(items).map((row) => [...row]);
    const out = [];
    const pending = [];
    rows.forEach((row) => {
      const idToken = row.map((cell) => String(cell || '').trim()).find((cell) => looksLikeId(cell)) || '';
      const prev = out[out.length - 1];
      const continuation =
        prev &&
        looksLikeTitle(prev[0] || '') &&
        row.filter((cell) => String(cell || '').trim()).length <= 2 &&
        idToken &&
        !(prev[1] && looksLikeId(prev[1])) &&
        !pending[pending.length - 1];
      if (continuation && prev) {
        pending[pending.length - 1] = idToken;
        return;
      }
      out.push([...row]);
      pending.push('');
    });
    const withId = pending.some(Boolean)
      ? out.map((row, i) => {
          const next = [...row];
          next.splice(1, 0, pending[i] || '');
          return next;
        })
      : out;
    return withId.filter((row) => row.some((cell) => String(cell || '').trim()));
  };
  const compactText = (text) => String(text || '').replace(/\s+/g, '').toLowerCase();
  const sameText = (a, b) => {
    const left = compactText(a);
    const right = compactText(b);
    if (!left || !right) return false;
    if (left === right) return true;
    const short = left.length <= right.length ? left : right;
    const long = left.length <= right.length ? right : left;
    if (short.length < 2) return false;
    return long.includes(short) && short.length / long.length >= 0.75;
  };
  const near = (word, item) => {
    const dy = Math.abs(word.y + word.h / 2 - (item.y + item.h / 2));
    const dx = Math.abs(word.x + word.w / 2 - (item.x + item.w / 2));
    return dy <= Math.max(word.h, item.h, 8) * 0.8 && dx <= Math.max(word.w, item.w, 8);
  };
  const overlapRatio = (word, other) => {
    const width = Math.min(word.x + word.w, other.x + other.w) - Math.max(word.x, other.x);
    const height = Math.min(word.y + word.h, other.y + other.h) - Math.max(word.y, other.y);
    if (width <= 0 || height <= 0) return 0;
    return (width * height) / Math.max(word.w * Math.max(word.h, 1), 1);
  };
  const reconcileGlyphs = (fileGlyphs, imageGlyphs) => {
    const file = fileGlyphs.filter((item) => String(item.text || '').trim()).map((item) => ({ ...item }));
    const image = imageGlyphs.filter((item) => String(item.text || '').trim());
    const dropFile = new Set();
    const extra = [];
    image.forEach((word) => {
      const hits = file
        .map((item, index) => ({ item, index }))
        .filter(({ item }) => overlapRatio(word, item) >= 0.15 || near(word, item));
      if (!hits.length) {
        extra.push(word);
        return;
      }
      const fileText = hits.map((hit) => compactText(hit.item.text)).join('');
      const imageText = compactText(word.text);
      const covered = Math.max(...hits.map((hit) => overlapRatio(word, hit.item)));
      if (imageText === fileText || (fileText.includes(imageText) && imageText.length / Math.max(fileText.length, 1) >= 0.75)) return;
      if (fileText && imageText.includes(fileText) && imageText.length > fileText.length) {
        hits.forEach((hit) => dropFile.add(hit.index));
        extra.push(word);
        return;
      }
      const fileMuchWider = hits.some((hit) => hit.item.w > word.w * 1.8);
      if (sameText(word.text, fileText) || (covered >= 0.55 && !fileMuchWider)) return;
      if (fileMuchWider) {
        hits.forEach((hit) => {
          if (word.x > hit.item.x) hit.item.w = Math.max(4, word.x - hit.item.x - 24);
        });
      }
      extra.push(word);
    });
    return file.filter((_, index) => !dropFile.has(index)).concat(extra);
  };
  const alignLines = (fileGlyphs, imageGlyphs) => {
    const tagged = [
      ...fileGlyphs.filter((item) => String(item.text || '').trim()).map((item) => ({ ...item, source: 'file' })),
      ...imageGlyphs.filter((item) => String(item.text || '').trim()).map((item) => ({ ...item, source: 'image' })),
    ];
    if (!tagged.length) return [];
    const heights = tagged.map((item) => item.h || 8).sort((a, b) => a - b);
    const tolerance = Math.max(2, heights[Math.floor(heights.length / 2)] * 0.6);
    const sorted = [...tagged].sort((a, b) => b.y - a.y || a.x - b.x);
    const bands = [];
    sorted.forEach((item) => {
      const last = bands[bands.length - 1];
      if (last && Math.abs(last.y - item.y) <= tolerance) last.items.push(item);
      else bands.push({ y: item.y, items: [item] });
    });
    return bands
      .map((band) => ({
        file: glyphsToPlainText(band.items.filter((item) => item.source === 'file')),
        image: glyphsToPlainText(band.items.filter((item) => item.source === 'image')),
      }))
      .filter((line) => line.file || line.image);
  };
  const compactToken = (text) => String(text || '').replace(/\s+/g, '').toLowerCase();
  const editDistance = (a, b) => {
    const prev = Array.from({ length: b.length + 1 }, (_, index) => index);
    const next = Array.from({ length: b.length + 1 }, () => 0);
    for (let i = 1; i <= a.length; i++) {
      next[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        next[j] = Math.min(next[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
      }
      for (let j = 0; j < prev.length; j++) prev[j] = next[j];
    }
    return prev[b.length];
  };
  const sameWord = (fileWord, pictureWord) => {
    if (sameText(fileWord, pictureWord)) return true;
    const left = compactToken(fileWord);
    const right = compactToken(pictureWord);
    if (!left || !right) return false;
    if (/^\d+$/.test(left) || /^\d+$/.test(right)) return left === right;
    if (Math.abs(left.length - right.length) > 2) return false;
    const dist = editDistance(left, right);
    const max = Math.max(left.length, right.length);
    return dist <= 2 && dist / max <= 0.34;
  };
  const fillLineGaps = (file, picture) => {
    const fileText = String(file || '').trim();
    const pictureText = String(picture || '').trim();
    if (!fileText) return pictureText;
    if (!pictureText) return fileText;
    const fileCompact = compactToken(fileText);
    const extras = pictureText.split(/\s+/).filter((token) => {
      const piece = token.trim();
      const folded = compactToken(piece);
      if (!folded) return false;
      if (fileCompact.includes(folded)) return false;
      return !fileText.split(/\s+/).some((word) => sameWord(word, piece));
    });
    if (!extras.length) return fileText;
    return fileText + ' ' + extras.join(' ');
  };
  const lineKeepsMoreLetters = (lineText, wordTexts) => {
    const line = String(lineText || '').replace(/\s/g, '');
    const words = (wordTexts || []).join('').replace(/\s/g, '');
    return line.length > words.length + 1;
  };
  const readingLine = (file, image, imageLine) => {
    const fileText = String(file || '').trim();
    const picture =
      !fileText && imageLine && lineKeepsMoreLetters(imageLine, [image]) ? imageLine : image || '';
    return fillLineGaps(fileText, picture);
  };
  const composeReadingText = (pages) => {
    const blocks = (pages || []).map((page, index) => {
      const rows = alignLines(page.fileGlyphs, page.imageGlyphs);
      const lines = page.imageLines || [];
      const body = rows.length
        ? rows
            .map((row, lineIndex) => readingLine(row.file, row.image, lines[lineIndex] || ''))
            .filter(Boolean)
            .join('\n')
        : lines.filter(Boolean).join('\n');
      if (pages.length < 2) return body;
      const label = 'Страница ' + (index + 1);
      return body ? label + '\n' + body : label;
    });
    return blocks.filter(Boolean).join('\n\n');
  };
  const composeTablePages = (pages) => {
    const out = [];
    (pages || []).forEach((page, index) => {
      if (pages.length > 1) out.push(['Страница ' + (index + 1)]);
      smartTableRows(reconcileGlyphs(page.fileGlyphs, page.imageGlyphs)).forEach((row) => out.push(row));
    });
    return out;
  };
  const rowsFromScreenText = (text) =>
    String(text || '')
      .split(/\n/)
      .map((line) => line.split('\t'))
      .filter((row) => row.some((cell) => String(cell || '').trim()));

  const root = document.createElement('div');
  root.setAttribute('data-pdf', '1');
  root.style.cssText = 'position:fixed;inset:0;z-index:2147483646;pointer-events:none;font:13px system-ui,sans-serif';
  document.documentElement.appendChild(root);

  let pdfDoc = null;
  let pageNum = 1;
  let pageCount = 0;
  let viewport = null;
  let pageGlyphs = [];
  let glyphsPage = 0;
  let region = null;
  let rubberBox = null;
  let studioApi = null;

  const panel = el(
    'div',
    'position:fixed;right:16px;bottom:16px;pointer-events:auto;background:#171a1f;color:#e8eaed;border:1px solid #2a3038;border-radius:10px;padding:10px;box-shadow:0 8px 28px rgba(0,0,0,.45);display:flex;flex-direction:column;gap:6px;max-width:280px',
  );
  const status = el('div', 'font-size:12px;color:#9aa0a6;min-height:1.2em', 'Выбери PDF-файл. Он останется в браузере.');
  status.setAttribute('data-pdf-status', '1');
  const setStatus = (text) => {
    status.textContent = text;
  };

  const modal = el(
    'div',
    'display:none;position:fixed;left:3%;top:3%;width:94%;height:90%;background:#121418;color:#e8eaed;border:1px solid #2a3038;border-radius:10px;box-shadow:0 8px 32px rgba(0,0,0,.55);pointer-events:auto;flex-direction:column;padding:10px;box-sizing:border-box',
  );
  const bar = el('div', 'display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-bottom:6px;cursor:move');
  const hint = el(
    'div',
    'font-size:12px;color:#c4c7cc;min-height:2.6em;margin:0 0 8px;line-height:1.35',
    'Наведи на кнопку — здесь написано, что она сделает.',
  );
  const stage = el('div', 'position:relative;flex:1 1 320px;overflow:auto;background:#0e0f12;border-radius:8px;min-width:240px;min-height:180px');
  const sheet = el('div', 'position:relative;width:max-content;margin:0 auto');
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'display:block';
  const overlay = el('div', 'position:absolute;left:0;top:0;cursor:crosshair;user-select:none');
  const rubber = el('div', 'position:absolute;border:2px dashed #3d8bff;background:rgba(61,139,255,.15);display:none');
  overlay.appendChild(rubber);
  sheet.append(canvas, overlay);
  stage.append(sheet);
  const body = el('div', 'display:flex;gap:10px;flex:1;min-height:0;flex-wrap:nowrap;overflow:auto');
  const side = el('div', 'flex:1 1 280px;min-width:240px;display:flex;flex-direction:column;gap:6px;min-height:180px');
  const draft = document.createElement('textarea');
  draft.setAttribute('aria-label', 'Текст из PDF');
  draft.placeholder = 'Здесь появится общий текст: буквы из файла и то, что нашлось на картинке. Поле можно править.';
  draft.style.cssText =
    'flex:1;min-height:120px;resize:none;background:#0e0f12;color:#e8eaed;border:1px solid #2a3038;border-radius:8px;padding:10px;font:13px/1.45 ui-monospace,Consolas,monospace;box-sizing:border-box';
  const progressWrap = el('div', 'min-height:28px;visibility:hidden');
  const progressLabel = el('div', 'font-size:12px;color:#e8eaed;margin-bottom:4px', '');
  const progressTrack = el('div', 'height:8px;background:#2a3038;border-radius:99px;overflow:hidden');
  const progressBar = el('div', 'height:100%;width:0%;background:#3d8bff;border-radius:99px;transition:width .15s linear');
  progressTrack.appendChild(progressBar);
  progressWrap.append(progressLabel, progressTrack);
  const compare = el(
    'div',
    'display:grid;grid-template-columns:1fr 1fr;gap:6px;max-height:220px;overflow:auto;font:12px/1.35 ui-monospace,Consolas,monospace',
  );
  const setProgress = (visible, percent, label) => {
    progressWrap.style.visibility = visible ? 'visible' : 'hidden';
    const value = Math.max(0, Math.min(100, Math.round(percent || 0)));
    progressBar.style.width = value + '%';
    progressLabel.textContent = label ? label + ' · ' + value + '%' : value + '%';
  };
  const textWrap = el('div', 'display:flex;flex-direction:column;gap:6px;flex:1;min-height:0');
  const tableWrap = el('div', 'display:none;flex:1;min-height:0;overflow:auto;border:1px solid #2a3038;border-radius:8px;background:#0e0f12');
  textWrap.append(
    draft,
    el('div', 'font-size:11px;color:#9aa0a6', 'Сопоставление: слева буквы из файла, справа с картинки. Так видно, что к чему относится.'),
    compare,
  );
  let viewMode = 'text';
  let lastMerged = [];
  let lastRows = [];
  let viewScale = 1.25;
  const textModeBtn = el('button', B + ';background:#0b5cad', 'Как на странице');
  const tableModeBtn = el('button', B, 'Таблица');
  const screenRows = () => {
    if (userEdited) return rowsFromScreenText(draft.value);
    if (lastRows.length) return lastRows;
    return smartTableRows(lastMerged);
  };
  const paintTable = () => {
    tableWrap.replaceChildren();
    const rows = screenRows();
    if (!rows.length) {
      tableWrap.append(el('div', 'padding:10px;color:#9aa0a6', 'Сначала выбери, что показать сверху: страницу, кусок или весь файл.'));
      return;
    }
    const table = document.createElement('table');
    table.style.cssText = 'border-collapse:collapse;width:100%;font:13px/1.35 sans-serif';
    rows.forEach((row, index) => {
      const tr = document.createElement('tr');
      row.forEach((cell) => {
        const td = document.createElement('td');
        td.textContent = cell;
        const numeric = /^-?\d+(?:[.,]\d+)?$/.test(String(cell || '').replace(/\s/g, ''));
        td.style.cssText = 'border:1px solid #2a3038;padding:6px 8px;vertical-align:top;white-space:pre-wrap' + (numeric ? ';text-align:right;font-variant-numeric:tabular-nums' : '');
        tr.appendChild(td);
      });
      if (index % 2 === 1) tr.style.background = '#14181e';
      table.appendChild(tr);
    });
    tableWrap.appendChild(table);
  };
  const setView = (mode) => {
    viewMode = mode;
    textWrap.style.display = mode === 'text' ? 'flex' : 'none';
    tableWrap.style.display = mode === 'table' ? 'block' : 'none';
    textModeBtn.style.background = mode === 'text' ? '#0b5cad' : '#333';
    tableModeBtn.style.background = mode === 'table' ? '#1a7f37' : '#333';
    if (mode === 'table') paintTable();
  };
  textModeBtn.title = 'Показать обычный текст в том порядке, как на странице.';
  tableModeBtn.title = 'Показать те же буквы таблицей. Кривые переносы собираются, как в «Текст → таблица».';
  textModeBtn.onclick = () => setView('text');
  tableModeBtn.onclick = () => setView('table');
  textModeBtn.onmouseenter = () => {
    hint.textContent = textModeBtn.title;
  };
  tableModeBtn.onmouseenter = () => {
    hint.textContent = tableModeBtn.title;
  };
  const switchRow = el('div', 'display:flex;gap:6px;flex-wrap:wrap');
  switchRow.append(textModeBtn, tableModeBtn);
  const viewPane = el('div', 'flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:6px');
  viewPane.append(progressWrap, textWrap, tableWrap);
  side.style.minHeight = '0';
  side.style.overflow = 'hidden';
  side.append(
    el('div', 'font-weight:600', 'Окно просмотра'),
    el(
      'div',
      'font-size:11px;color:#9aa0a6;line-height:1.35',
      'Кнопки сверху выбирают, что показать. Здесь переключается вид: текст как на странице или таблица.',
    ),
    switchRow,
    viewPane,
  );
  body.append(stage, side);
  modal.append(bar, hint, body);
  root.appendChild(modal);

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = 'application/pdf,.pdf';
  fileInput.style.display = 'none';
  root.appendChild(fileInput);

  const vendorUrl = (name) => {
    const candidates = [
      new URL('../vendor/' + name, toolsBase).href,
      new URL('vendor/' + name, toolsBase).href,
    ];
    return candidates;
  };

  const loadPdfJs = async () => {
    if (window.pdfjsLib?.getDocument) return window.pdfjsLib;
    const urls = vendorUrl('pdf.min.js');
    let last = null;
    for (const src of urls) {
      try {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = src;
          s.onload = resolve;
          s.onerror = () => reject(new Error('pdf.js'));
          document.head.appendChild(s);
        });
        if (window.pdfjsLib?.getDocument) {
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = src.replace(/pdf\.min\.js(\?.*)?$/, 'pdf.worker.min.js');
          return window.pdfjsLib;
        }
      } catch (err) {
        last = err;
      }
    }
    throw last || new Error('Не удалось загрузить чтение PDF');
  };

  const glyphsFromPage = async (page) => {
    const content = await page.getTextContent();
    return (content.items || [])
      .filter((item) => item.str && item.transform && String(item.str).trim())
      .map((item) => ({
        text: String(item.str),
        x: item.transform[4],
        y: item.transform[5],
        w: item.width || 0,
        h: item.height || Math.abs(item.transform[3]) || 10,
      }));
  };

  let userEdited = false;
  let writing = false;
  let token = 0;
  let tableBox = null;
  let workerPromise = null;
  const ocrByPage = new Map();
  const ocrLines = new Map();
  draft.addEventListener('input', () => {
    if (!writing) userEdited = true;
  });
  const setDraft = (text, force) => {
    if (!force && userEdited) return;
    writing = true;
    draft.value = text;
    writing = false;
    if (force) userEdited = false;
  };
  const renderCompare = (fileGlyphs, imageGlyphs) => {
    const line = (text, color) => el('div', 'white-space:pre-wrap;color:' + color + ';min-height:1.2em', text || '—');
    const rows = alignLines(fileGlyphs, imageGlyphs);
    compare.replaceChildren(
      el('div', 'color:#9aa0a6', 'Из файла'),
      el('div', 'color:#9ecbff', 'С картинки'),
    );
    if (!rows.length) {
      compare.append(line('пусто', '#9aa0a6'), line('пусто', '#9aa0a6'));
      return;
    }
    rows.forEach((row) => compare.append(line(row.file, '#e8eaed'), line(row.image, '#9ecbff')));
  };

  let pageRender = null;
  const pageLabel = el('div', 'font-size:12px;color:#e8eaed;min-width:9em', 'Страница —');
  pageLabel.setAttribute('data-pdf-page', '1');
  const showPage = async (num) => {
    if (!pdfDoc) return;
    const previous = pageNum;
    const mine = ++token;
    try { pageRender?.cancel(); } catch { /* an older page may already be finished */ }
    if (previous !== num) setStatus('Дочитываю предыдущую страницу. Потом покажу страницу ' + num + '.');
    pageNum = num;
    region = null;
    rubberBox = null;
    rubber.style.display = 'none';
    const page = await pdfDoc.getPage(num);
    if (mine !== token) return;
    viewport = page.getViewport({ scale: viewScale });
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    overlay.style.width = viewport.width + 'px';
    overlay.style.height = viewport.height + 'px';
    const task = page.render({ canvasContext: canvas.getContext('2d'), viewport });
    pageRender = task;
    try {
      await task.promise;
    } catch (err) {
      if (mine !== token) return;
      throw err;
    }
    if (mine !== token) return;
    pageGlyphs = await glyphsFromPage(page);
    if (mine !== token) return;
    glyphsPage = num;
    userEdited = false;
    setDraft(glyphsToPlainText(pageGlyphs), true);
    renderCompare(pageGlyphs, []);
    pageLabel.textContent = 'Страница ' + num + ' из ' + pageCount;
    setStatus(
      pageGlyphs.length
        ? `Показываю страницу ${num} из ${pageCount}. Буквы из файла уже в поле. Смотрю картинку.`
        : `Показываю страницу ${num} из ${pageCount}. В файле букв нет. Смотрю картинку.`,
    );
    modal.style.display = 'flex';
    panel.style.display = 'none';
    if (typeof markSource === 'function') markSource('page');
    void finishView('page', mine, false);
  };

  const ready = (which) => {
    if (which === 'region' && !region) {
      setStatus('Сначала обведи область на странице.');
      return false;
    }
    if (!pdfDoc) {
      setStatus('Сначала выбери PDF.');
      return false;
    }
    return true;
  };

  const statusRu = (status) => {
    if (status === 'loading tesseract core') return 'Скачиваю распознаватель';
    if (status === 'initializing tesseract') return 'Запускаю распознаватель';
    if (status === 'loading language traineddata') return 'Загружаю русский и английский';
    if (status === 'initializing api') return 'Готовлю распознавание';
    if (status === 'recognizing text') return 'Распознаю картинку';
    return 'Распознаю';
  };
  const simdOk = async () => {
    try {
      return WebAssembly.validate(
        Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15, 253, 98, 11),
      );
    } catch {
      return false;
    }
  };
  const idbStore = () => new Promise((resolve, reject) => {
    const req = indexedDB.open('keyval-store', 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('keyval')) req.result.createObjectStore('keyval');
    };
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
  });
  const idbHas = async (key) => {
    try {
      const db = await idbStore();
      return await new Promise((resolve) => {
        const tx = db.transaction('keyval', 'readonly');
        const get = tx.objectStore('keyval').get(key);
        get.onsuccess = () => resolve(typeof get.result !== 'undefined');
        get.onerror = () => resolve(false);
      });
    } catch {
      return false;
    }
  };
  const idbPut = async (key, value) => {
    const db = await idbStore();
    await new Promise((resolve, reject) => {
      const tx = db.transaction('keyval', 'readwrite');
      tx.objectStore('keyval').put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  };
  const fetchBytes = async (url, onPct) => {
    let cache = null;
    try {
      cache = window.caches ? await caches.open('ch-ocr-v1') : null;
    } catch {
      cache = null;
    }
    if (cache) {
      const hit = await cache.match(url);
      if (hit) {
        onPct(1);
        return new Uint8Array(await hit.arrayBuffer());
      }
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error('Не удалось скачать распознаватель');
    const len = Number(res.headers.get('content-length') || 0);
    if (!res.body || !res.body.getReader) {
      onPct(1);
      return new Uint8Array(await res.arrayBuffer());
    }
    const reader = res.body.getReader();
    const chunks = [];
    let loaded = 0;
    while (true) {
      const step = await reader.read();
      if (step.done) break;
      chunks.push(step.value);
      loaded += step.value.byteLength;
      onPct(len ? Math.min(1, loaded / len) : 0);
    }
    const bytes = new Uint8Array(loaded);
    let offset = 0;
    chunks.forEach((chunk) => {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    });
    if (cache) {
      try {
        await cache.put(url, new Response(bytes.slice()));
      } catch {
        /* the browser may still keep the file */
      }
    }
    return bytes;
  };
  const loadScript = async (urls) => {
    if (window.Tesseract?.createWorker) return;
    let last = null;
    for (const src of urls) {
      try {
        await new Promise((resolve, reject) => {
          const script = document.createElement('script');
          script.src = src;
          script.onload = resolve;
          script.onerror = () => reject(new Error('Распознаватель'));
          document.head.appendChild(script);
        });
        if (window.Tesseract?.createWorker) return;
      } catch (err) {
        last = err;
      }
    }
    throw last || new Error('Распознаватель не запустился');
  };
  const ensureWorker = () => {
    if (workerPromise) return workerPromise;
    workerPromise = (async () => {
      const coreName = (await simdOk())
        ? 'core/tesseract-core-simd-lstm.wasm.js'
        : 'core/tesseract-core-lstm.wasm.js';
      const files = [
        ['worker.min.js', null],
        [coreName, null],
        ['lang/eng.traineddata.gz', './eng.traineddata'],
        ['lang/rus.traineddata.gz', './rus.traineddata'],
      ];
      let saved = false;
      try {
        saved = localStorage.getItem('ch-ocr-v1') === '1';
      } catch {
        saved = false;
      }
      const urls = {};
      for (let index = 0; index < files.length; index++) {
        const name = files[index][0];
        const idbKey = files[index][1];
        const label = saved ? 'Распознаватель уже в браузере' : 'Скачиваю распознаватель';
        if (idbKey && (await idbHas(idbKey))) {
          setProgress(true, ((index + 1) / files.length) * 100, label);
          continue;
        }
        let bytes = null;
        let used = '';
        let error = null;
        for (const url of vendorUrl('tesseract/' + name)) {
          try {
            bytes = await fetchBytes(url, (pct) => {
              setProgress(true, ((index + pct) / files.length) * 100, label);
            });
            used = url;
            error = null;
            break;
          } catch (err) {
            error = err;
          }
        }
        if (!bytes) throw error || new Error('Не удалось скачать распознаватель');
        urls[name] = used;
        if (idbKey) {
          try {
            await idbPut(idbKey, bytes);
          } catch {
            /* the file address is still a fallback */
          }
        }
      }
      const workerUrl = urls['worker.min.js'] || vendorUrl('tesseract/worker.min.js')[0];
      const coreUrl = urls[coreName] || vendorUrl('tesseract/' + coreName)[0];
      const langUrl = urls['lang/rus.traineddata.gz'] || vendorUrl('tesseract/lang/rus.traineddata.gz')[0];
      await loadScript(vendorUrl('tesseract/tesseract.min.js'));
      if (!window.Tesseract?.createWorker) throw new Error('Распознаватель не запустился');
      const worker = await window.Tesseract.createWorker('rus+eng', 1, {
        workerPath: workerUrl,
        corePath: coreUrl.replace(/[^/]+$/, ''),
        langPath: langUrl.replace(/[^/]+$/, ''),
        gzip: true,
        workerBlobURL: true,
        cacheMethod: 'write',
        logger: (message) => {
          setProgress(true, Math.round((message.progress || 0) * 100), statusRu(message.status));
        },
      });
      try {
        localStorage.setItem('ch-ocr-v1', '1');
      } catch {
        /* private mode */
      }
      return worker;
    })().catch((err) => {
      workerPromise = null;
      throw err;
    });
    return workerPromise;
  };
  const keepWord = (word) => word && String(word.text || '').trim() && (word.confidence == null || word.confidence >= 40);
  const boxGlyph = (text, box, vp) => {
    const a = vp.convertToPdfPoint(box?.x0 || 0, box?.y0 || 0);
    const b = vp.convertToPdfPoint(box?.x1 || 0, box?.y1 || 0);
    return {
      text: String(text || '').replace(/\s+/g, ' ').trim(),
      x: Math.min(a[0], b[0]),
      y: Math.min(a[1], b[1]),
      w: Math.abs(b[0] - a[0]) || 4,
      h: Math.abs(b[1] - a[1]) || 8,
    };
  };
  const wordsToGlyphs = (data, vp) => {
    const lines = (data && data.lines) || [];
    if (lines.length) {
      const out = [];
      const linesOut = [];
      lines.forEach((line) => {
        const words = (line.words || []).filter(keepWord);
        const lineText = String(line.text || '').replace(/\s+/g, ' ').trim();
        const wordText = words.map((word) => String(word.text || '').trim()).join('');
        const lineLonger = !!(lineText && lineText.replace(/\s/g, '').length > wordText.replace(/\s/g, '').length + 1 && line.bbox);
        if (words.length) {
          words.forEach((word) => {
            const glyph = boxGlyph(word.text, word.bbox, vp);
            if (glyph.text) out.push(glyph);
          });
          linesOut.push(lineLonger ? lineText : '');
          return;
        }
        if (lineText && line.bbox) {
          const glyph = boxGlyph(lineText, line.bbox, vp);
          if (glyph.text) out.push(glyph);
          linesOut.push(lineText);
        }
      });
      if (out.length || linesOut.length) return { glyphs: out, lines: linesOut };
    }
    const glyphs = ((data && data.words) || []).filter(keepWord).map((word) => boxGlyph(word.text, word.bbox, vp)).filter((glyph) => glyph.text);
    return { glyphs, lines: [] };
  };
  const recognizePage = async (index, myToken, onPart) => {
    const psm = viewMode === 'table' ? '6' : '3';
    const cacheKey = index + ':' + psm;
    if (ocrByPage.has(cacheKey)) return ocrByPage.get(cacheKey);
    const page = await pdfDoc.getPage(index);
    const base = page.getViewport({ scale: 1 });
    const longest = Math.max(base.width, base.height, 1);
    const scale = Math.min(300 / 72, 2400 / longest);
    const vp = page.getViewport({ scale });
    const shot = document.createElement('canvas');
    shot.width = Math.max(1, Math.floor(vp.width));
    shot.height = Math.max(1, Math.floor(vp.height));
    await page.render({ canvasContext: shot.getContext('2d'), viewport: vp }).promise;
    if (myToken !== token) return null;
    const worker = await ensureWorker((pct, label) => onPart(pct, label));
    if (myToken !== token) return null;
    if (typeof worker.setParameters === 'function') {
      try {
        await worker.setParameters({ tessedit_pageseg_mode: psm });
      } catch {
        /* the reader keeps its previous page mode */
      }
    }
    onPart(0, 'Распознаю картинку');
    const result = await worker.recognize(shot);
    if (myToken !== token) return null;
    const parsed = wordsToGlyphs(result && result.data, vp);
    const packed = { glyphs: parsed.glyphs || [], lines: parsed.lines || [] };
    ocrByPage.set(cacheKey, packed);
    return packed;
  };
  const gather = async (which, myToken) => {
    const indexes = which === 'file' ? Array.from({ length: pageCount }, (_, i) => i + 1) : [pageNum];
    const pages = [];
    for (let n = 0; n < indexes.length; n++) {
      if (myToken !== token) return null;
      const index = indexes[n];
      let fileGlyphs = index === glyphsPage ? pageGlyphs : null;
      if (!fileGlyphs) fileGlyphs = await glyphsFromPage(await pdfDoc.getPage(index));
      const recognized = await recognizePage(index, myToken, (pct, label) => {
        const overall = ((n + pct / 100) / indexes.length) * 100;
        const prefix = indexes.length > 1 ? `Страница ${index} из ${pageCount}. ` : '';
        setProgress(true, overall, prefix + label);
      });
      if (!recognized || myToken !== token) return null;
      const imageGlyphs = recognized.glyphs || [];
      pages.push({
        fileGlyphs: which === 'region' ? filterGlyphs(fileGlyphs, region) : fileGlyphs,
        imageGlyphs: which === 'region' ? filterGlyphs(imageGlyphs, region) : imageGlyphs,
        imageLines: recognized.lines || [],
      });
    }
    return { pages };
  };
  const renderComparePages = (pages) => {
    const line = (text, color) => el('div', 'white-space:pre-wrap;color:' + color + ';min-height:1.2em', text || '—');
    compare.replaceChildren(
      el('div', 'color:#9aa0a6', 'Из файла'),
      el('div', 'color:#9ecbff', 'С картинки'),
    );
    let any = false;
    (pages || []).forEach((page, index) => {
      if (pages.length > 1) {
        compare.append(line('Страница ' + (index + 1), '#9aa0a6'), line('', '#9aa0a6'));
      }
      alignLines(page.fileGlyphs, page.imageGlyphs).forEach((row) => {
        any = true;
        compare.append(line(row.file, '#e8eaed'), line(row.image, '#9ecbff'));
      });
    });
    if (!any) compare.append(line('пусто', '#9aa0a6'), line('пусто', '#9aa0a6'));
  };
  const finishView = async (which, myToken, force) => {
    try {
      setProgress(true, 1, 'Смотрю картинку');
      const found = await gather(which, myToken);
      if (!found || myToken !== token) return;
      const text = composeReadingText(found.pages);
      lastRows = composeTablePages(found.pages);
      lastMerged = found.pages.length === 1
        ? reconcileGlyphs(found.pages[0].fileGlyphs, found.pages[0].imageGlyphs)
        : [];
      renderComparePages(found.pages);
      setProgress(false, 100, '');
      const label = which === 'file' ? 'весь файл' : which === 'region' ? 'обведённый кусок' : 'эта страница';
      if (!text.trim() && !lastRows.length) {
        setDraft('', force);
        if (viewMode === 'table') paintTable();
        setStatus('Ни в файле, ни на картинке букв не нашлось.');
        return;
      }
      const before = userEdited;
      setDraft(text, force);
      if (viewMode === 'table') paintTable();
      if (!force && before) setStatus('Картинка готова. Поле не менял: ты уже правил текст.');
      else setStatus(`Показываю: ${label}. Вид можно сменить: «Как на странице» или «Таблица».`);
    } catch (err) {
      if (myToken !== token) return;
      setProgress(false, 0, '');
      setStatus((err && err.message) || 'Картинку распознать не удалось. В поле остались буквы из файла.');
    }
  };
  const fillField = async (which) => {
    if (!ready(which)) return;
    const mine = ++token;
    const fileNow = which === 'page' ? pageGlyphs : which === 'region' ? filterGlyphs(pageGlyphs, region) : null;
    if (fileNow && glyphsPage === pageNum) {
      setDraft(glyphsToPlainText(fileNow), true);
      renderCompare(fileNow, []);
    }
    setStatus('Смотрю картинку и складываю с буквами из файла.');
    await finishView(which, mine, true);
  };

  const copyDraft = async () => {
    const tableText = screenRows().map((row) => row.join('\t')).join('\n');
    const text = viewMode === 'table' && tableText.trim() ? tableText : draft.value;
    if (!text.trim()) {
      setStatus('В поле пока пусто.');
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Скопировано то, что сейчас в поле.');
    } catch {
      draft.focus();
      draft.select();
      setStatus('Само не скопировалось. Текст в поле уже выделен — нажми Ctrl+C.');
    }
  };

  const ensureStudio = async () => {
    if (window.__CH_Studio?.mount) return window.__CH_Studio;
    const bundled = window.__CH_BUNDLE__?.sources?.['table-studio.js'];
    if (bundled) (0, eval)(bundled);
    else {
      const url = new URL('table-studio.js', toolsBase).href + '?' + Date.now();
      (0, eval)(await (await fetch(url)).text());
    }
    if (!window.__CH_Studio?.mount) throw new Error('Редактор не загрузился');
    return window.__CH_Studio;
  };
  let excelBusy = false;
  const downloadExcel = async () => {
    if (excelBusy) return;
    const rows = screenRows();
    if (!rows.length) {
      setStatus('Сначала выбери, что показать сверху.');
      return;
    }
    excelBusy = true;
    try {
      let studio = null;
      try {
        studio = await ensureStudio();
      } catch {
        studio = null;
      }
      if (studio?.downloadXlsx) {
        try {
          const ok = await studio.downloadXlsx(rows, toolsBase);
          if (ok) {
            setStatus('Excel скачан.');
            return;
          }
        } catch {
          /* запасной файл ниже */
        }
      }
      const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const html =
        '<html><head><meta charset="utf-8"></head><body><table border="1">' +
        rows.map((row) => '<tr>' + row.map((cell) => `<td>${esc(cell)}</td>`).join('') + '</tr>').join('') +
        '</table></body></html>';
      if (typeof URL.createObjectURL !== 'function') {
        setStatus('Не удалось скачать Excel.');
        return;
      }
      const a = document.createElement('a');
      const url = URL.createObjectURL(new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel' }));
      a.href = url;
      a.download = 'export_' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.xls';
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url);
      setStatus('Скачан запасной файл .xls.');
    } catch {
      setStatus('Не удалось скачать Excel.');
    } finally {
      excelBusy = false;
    }
  };

  const closeTable = () => {
    document.removeEventListener('keydown', onTableKey, true);
    studioApi?.destroy?.();
    studioApi = null;
    tableBox?.remove();
    tableBox = null;
  };
  const onTableKey = (event) => {
    const esc = event.key === 'Escape' || event.key === 'Esc' || event.code === 'Escape';
    if (!esc || !tableBox) return;
    event.preventDefault();
    event.stopPropagation();
    closeTable();
  };
  const openTableRows = async (rows) => {
    closeTable();
    const view = el('div', 'flex:1;overflow:hidden;display:flex;flex-direction:column;min-height:0');
    const box = el(
      'div',
      'position:fixed;left:8%;top:8%;width:84%;height:80%;background:#171a1f;color:#e8eaed;border:1px solid #2a3038;border-radius:10px;z-index:2147483647;display:flex;flex-direction:column;padding:10px;box-sizing:border-box;pointer-events:auto',
    );
    box.setAttribute('data-pdf-table', '1');
    const close = el('button', B + ';flex:0 0 auto;position:relative;z-index:2', 'Закрыть таблицу', () => closeTable());
    box.append(close, view);
    root.appendChild(box);
    tableBox = box;
    document.addEventListener('keydown', onTableKey, true);
    const Studio = await ensureStudio();
    studioApi?.destroy?.();
    studioApi = Studio.mount(view, { rows, toolsBase });
  };
  const openTable = async (which) => {
    if (!ready(which)) return;
    const mine = ++token;
    setStatus('Собираю таблицу из файла и картинки.');
    const found = await gather(which, mine);
    if (!found || mine !== token) return;
    const rows = composeTablePages(found.pages);
    setProgress(false, 100, '');
    renderComparePages(found.pages);
    if (!rows.length) {
      setStatus('Ни в файле, ни на картинке букв не нашлось.');
      return;
    }
    lastRows = rows;
    lastMerged = found.pages.length === 1
      ? reconcileGlyphs(found.pages[0].fileGlyphs, found.pages[0].imageGlyphs)
      : [];
    setDraft(composeReadingText(found.pages), true);
    setView('table');
    await openTableRows(rows);
    setStatus('Таблица открыта. Закрывается кнопкой «Закрыть таблицу» или клавишей Esc.');
  };

  fileInput.onchange = async () => {
    const file = fileInput.files && fileInput.files[0];
    if (!file) return;
    setStatus('Читаю PDF…');
    ocrByPage.clear();
    ocrLines.clear();
    token += 1;
    try {
      const pdfjs = await loadPdfJs();
      const data = await file.arrayBuffer();
      pdfDoc = await pdfjs.getDocument({ data }).promise;
      pageCount = pdfDoc.numPages;
      await showPage(1);
    } catch (err) {
      setStatus(err.message || 'Не удалось прочитать PDF');
    }
    fileInput.value = '';
  };

  let start = null;
  const pointOnCanvas = (e) => {
    const rect = canvas.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const paintRubber = (box) => {
    rubber.style.display = 'block';
    rubber.style.left = box.left + 'px';
    rubber.style.top = box.top + 'px';
    rubber.style.width = box.width + 'px';
    rubber.style.height = box.height + 'px';
  };
  overlay.onmousedown = (e) => {
    if (!viewport) return;
    e.preventDefault();
    start = pointOnCanvas(e);
    paintRubber({ left: start.x, top: start.y, width: 0, height: 0 });
    const move = (ev) => {
      if (!start) return;
      const p = pointOnCanvas(ev);
      paintRubber({
        left: Math.min(start.x, p.x),
        top: Math.min(start.y, p.y),
        width: Math.abs(p.x - start.x),
        height: Math.abs(p.y - start.y),
      });
    };
    const up = (ev) => {
      document.removeEventListener('mousemove', move);
      document.removeEventListener('mouseup', up);
      if (!start || !viewport) return;
      const p = pointOnCanvas(ev);
      const box = {
        left: Math.min(start.x, p.x),
        top: Math.min(start.y, p.y),
        width: Math.abs(p.x - start.x),
        height: Math.abs(p.y - start.y),
      };
      start = null;
      if (box.width < 4 && box.height < 4) {
        if (rubberBox) paintRubber(rubberBox);
        else rubber.style.display = 'none';
        return;
      }
      const a = viewport.convertToPdfPoint(box.left, box.top);
      const b = viewport.convertToPdfPoint(box.left + box.width, box.top + box.height);
      region = { x1: a[0], y1: a[1], x2: b[0], y2: b[1] };
      rubberBox = box;
      paintRubber(box);
      setStatus('Область отмечена. Показываю только её.');
      if (typeof markSource === 'function') markSource('region');
      void fillField('region');
    };
    document.addEventListener('mousemove', move);
    document.addEventListener('mouseup', up);
  };

  const go = (delta) => {
    if (!pdfDoc) return;
    const next = Math.min(pageCount, Math.max(1, pageNum + delta));
    void showPage(next);
  };

  const tip = (label, css, title, on) => {
    const button = el('button', css, label, on);
    button.title = title;
    button.onmouseenter = () => {
      hint.textContent = title;
    };
    return button;
  };

  const sourceBtns = {};
  const markSource = (which) => {
    Object.keys(sourceBtns).forEach((key) => {
      sourceBtns[key].style.background = key === which ? '#0b5cad' : '#333';
    });
  };
  const showSource = (which) => {
    markSource(which);
    void fillField(which);
  };
  sourceBtns.page = tip(
    'Эта страница',
    B + ';background:#0b5cad',
    'Показать в окне справа эту страницу. Вид — текст как на странице или таблица, переключатель там же.',
    () => showSource('page'),
  );
  sourceBtns.region = tip(
    'Обведённый кусок',
    B,
    'Показать в окне только обведённую рамку. Сначала протяни рамку по странице.',
    () => showSource('region'),
  );
  sourceBtns.file = tip(
    'Весь файл',
    B,
    'Показать в окне все страницы подряд, сверху вниз.',
    () => showSource('file'),
  );
  const prevBtn = tip('←', B, 'Предыдущая страница.', () => go(-1));
  const nextBtn = tip('→', B, 'Следующая страница.', () => go(1));
  prevBtn.setAttribute('aria-label', 'Предыдущая страница');
  nextBtn.setAttribute('aria-label', 'Следующая страница');
  const showLabel = el('div', 'font-size:12px;color:#9aa0a6;margin-right:2px', 'Показать:');
  const zoomOut = tip('Мельче', B, 'Уменьшить страницу на экране. Распознавание от этого не мельчает.', () => {
    if (!pdfDoc) {
      setStatus('Сначала выбери PDF.');
      return;
    }
    viewScale = Math.min(3, Math.max(0.5, Math.round(viewScale * 0.8 * 100) / 100));
    void showPage(pageNum);
  });
  const zoomIn = tip('Крупнее', B, 'Увеличить страницу на экране.', () => {
    if (!pdfDoc) {
      setStatus('Сначала выбери PDF.');
      return;
    }
    viewScale = Math.min(3, Math.max(0.5, Math.round(viewScale * 1.25 * 100) / 100));
    void showPage(pageNum);
  });
  bar.append(
    prevBtn,
    nextBtn,
    pageLabel,
    showLabel,
    sourceBtns.page,
    sourceBtns.region,
    sourceBtns.file,
    zoomOut,
    zoomIn,
  );
  const fold = tip('Свернуть окно', B + ';margin-left:auto', 'Спрятать окно. Файл останется, его можно открыть снова.', () => {
    closeTable();
    modal.style.display = 'none';
    panel.style.display = 'flex';
  });
  const closeWindow = tip('Закрыть', B + ';background:#a00', 'Убрать инструмент. Файл придётся выбрать снова.', () => window.__pdf.destroy());
  bar.append(fold, closeWindow);
  switchRow.append(
    tip('Скопировать', B + ';background:#0b5cad', 'Скопировать то, что сейчас видно: текст как на странице или таблицу.', () => void copyDraft()),
    tip('Скачать Excel', B + ';background:#1a7f37', 'Скачать таблицу файлом Excel. Окно не меняется.', () => void downloadExcel()),
  );

  panel.append(
    el('div', 'font-weight:600', 'PDF → текст'),
    status,
    el('button', B + ';background:#0b5cad', 'Выбрать PDF', () => fileInput.click()),
    el(
      'div',
      'font-size:11px;color:#9aa0a6;line-height:1.35',
      'Файл остаётся в браузере. Буквы из файла и с картинки складываются в одно поле. Первый раз распознаватель сохраняется в браузере, проценты показывают, что это не зависло.',
    ),
    (() => {
      const closeTool = el('button', B + ';background:#a00', 'Закрыть инструмент', () => window.__pdf.destroy());
      closeTool.title = 'Убрать инструмент. Файл придётся выбрать снова.';
      return closeTool;
    })(),
  );
  root.appendChild(panel);

  window.__pdf = {
    destroy() {
      token += 1;
      closeTable();
      const pending = workerPromise;
      workerPromise = null;
      pending?.then((worker) => worker.terminate?.()).catch(() => {});
      studioApi?.destroy?.();
      root.remove();
      delete window.__pdf;
    },
    _test: {
      filterGlyphs,
      glyphsToPlainText,
      glyphsToGrid,
      reconcileGlyphs,
      alignLines,
      smartTableRows,
      wordsToGlyphs,
      fillLineGaps,
      composeReadingText,
      rowsFromScreenText,
      openTableRows,
      setMerged: (glyphs) => {
        lastMerged = glyphs || [];
        lastRows = smartTableRows(lastMerged);
        userEdited = false;
      },
    },
  };
})();
