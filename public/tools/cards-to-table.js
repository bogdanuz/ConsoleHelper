(() => {
  if (window.__ch_panelGeom) return;
  const pad = 8;
  const layoutViewport = () => {
    const vv = window.visualViewport;
    if (vv && vv.width > 0 && vv.height > 0) return { width: vv.width, height: vv.height };
    return { width: window.innerWidth, height: window.innerHeight };
  };
  const topBelowSiteChrome = () => {
    const vw = layoutViewport().width;
    let bottom = 0;
    const nodes = document.querySelectorAll('header, nav, [role="banner"], body > *');
    let scanned = 0;
    for (const el of nodes) {
      if (scanned++ > 120) break;
      if (!el || el.closest('[data-ch]')) continue;
      let pos = '';
      try {
        pos = getComputedStyle(el).position;
      } catch {
        continue;
      }
      if (pos !== 'fixed' && pos !== 'sticky') continue;
      const rect = el.getBoundingClientRect();
      if (rect.top > 12 || rect.height < 20 || rect.width < vw * 0.22) continue;
      if (rect.bottom > bottom && rect.top < 160) bottom = rect.bottom;
    }
    return bottom > 0 ? Math.max(16, Math.round(bottom + pad)) : 16;
  };
  const clampSize = (w, h, limits = {}) => {
    const minW = limits.minW ?? 280;
    const minH = limits.minH ?? 200;
    const vp = layoutViewport();
    const maxW = Math.max(minW, limits.maxW ?? vp.width - 24);
    const maxH = Math.max(minH, limits.maxH ?? vp.height - 24);
    return {
      width: Math.round(Math.min(maxW, Math.max(minW, w))),
      height: Math.round(Math.min(maxH, Math.max(minH, h))),
    };
  };
  const clampPosition = (left, top, panelW, panelH) => {
    const vp = layoutViewport();
    const minTop = topBelowSiteChrome();
    const pw = Math.max(80, Math.min(panelW || 340, vp.width - pad * 2));
    const ph = Math.max(80, Math.min(panelH || 240, vp.height - pad * 2));
    const maxLeft = Math.max(pad, vp.width - pw - pad);
    const maxTop = Math.max(minTop, vp.height - ph - pad);
    const l = Number.isFinite(left) ? left : pad;
    const t = Number.isFinite(top) ? top : minTop;
    return {
      left: Math.round(Math.min(maxLeft, Math.max(pad, l))),
      top: Math.round(Math.min(maxTop, Math.max(minTop, t))),
    };
  };
  const applyTo = (el, limits, defaults = {}) => {
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const defW = defaults.width ?? 340;
    const defH = defaults.height ?? 240;
    const s = clampSize(rect.width || defW, rect.height || defH, limits);
    el.style.width = s.width + 'px';
    el.style.height = s.height + 'px';
    if (defaults.clearMaxHeight) el.style.maxHeight = 'none';
    const p = clampPosition(rect.left, rect.top, s.width, s.height);
    el.style.left = p.left + 'px';
    el.style.top = p.top + 'px';
    el.style.right = 'auto';
    return { size: s, position: p };
  };
  const bindViewport = (fn) => {
    const onVp = () => fn();
    addEventListener('resize', onVp);
    window.visualViewport?.addEventListener('resize', onVp);
    return () => {
      removeEventListener('resize', onVp);
      window.visualViewport?.removeEventListener('resize', onVp);
    };
  };
  window.__ch_panelGeom = {
    pad,
    layoutViewport,
    topBelowSiteChrome,
    clampSize,
    clampPosition,
    applyTo,
    bindViewport,
  };
})();
(() => {
  window.__tx?.destroy?.();
  window.__tp?.destroy?.();
  window.__ch_shot?.destroy?.();
  window.__cards?.destroy?.();
  if (!document.getElementById('ch-tokens')) {
    const s = document.createElement('style');
    s.id = 'ch-tokens';
    s.textContent = ":root,.ch-ui{--ch-bg:#171a1f;--ch-surface:#1e232b;--ch-text:#e8eaed;--ch-muted:#9aa0a6;--ch-line:#2a3038;--ch-primary:#3d8bff;--ch-success:#1a7f37;--ch-danger:#a00;--ch-focus:#8ab4f8;--ch-warn:#e6c07b;--ch-radius:10px;--ch-space:8px;--ch-font:system-ui,\"Segoe UI\",sans-serif;--ch-shadow:0 8px 28px rgba(0,0,0,.45)}.ch-panel{position:fixed;right:16px;top:16px;pointer-events:auto;background:var(--ch-bg,#171a1f);color:var(--ch-text,#e8eaed);border:1px solid var(--ch-line,#2a3038);border-radius:var(--ch-radius,10px);padding:12px;box-shadow:var(--ch-shadow,0 8px 28px rgba(0,0,0,.45));display:flex;flex-direction:column;gap:8px;min-width:min(280px,calc(100vw - 32px));max-width:min(340px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:hidden;font:14px/1.4 var(--ch-font,system-ui,sans-serif);z-index:2147483647;box-sizing:border-box}.ch-panel-title{font-weight:600;font-size:14px;line-height:1.3;cursor:move;flex-shrink:0}.ch-panel-status{font-size:13px;color:var(--ch-muted,#9aa0a6);min-height:1.2em;overflow-wrap:anywhere;flex-shrink:0}.ch-panel-actions{display:flex;flex-direction:column;gap:6px;flex-shrink:0;overflow:auto;min-height:0}.ch-panel-footer{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px;flex-shrink:0}.ch-panel-progress{height:8px;border-radius:999px;background:var(--ch-line,#2a3038);overflow:hidden;visibility:hidden;flex-shrink:0}.ch-panel-tip{font-size:11px;color:var(--ch-muted,#9aa0a6);line-height:1.35}.ch-panel-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.ch-panel-wide{min-width:360px;max-width:min(560px,92vw);width:min(560px,92vw);max-height:80vh}.ch-panel-studio{width:min(92vw,960px);height:min(86vh,720px);max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);min-width:min(420px,92vw)}.ch-panel-body{flex:1;overflow:hidden;display:flex;flex-direction:column;min-height:0}.ch-btn{pointer-events:auto;cursor:pointer;border:0;border-radius:8px;padding:8px 12px;color:var(--ch-text,#e8eaed);background:var(--ch-surface,#1e232b);font:600 13px var(--ch-font,system-ui,sans-serif);margin:0;min-height:32px;min-width:32px;box-sizing:border-box;text-align:left}.ch-btn:hover{filter:brightness(1.08)}.ch-btn:active{filter:brightness(0.95)}.ch-btn:disabled,.ch-btn[aria-disabled=\"true\"]{opacity:.45;cursor:not-allowed;filter:none}@keyframes ch-busy-pulse{0%,100%{opacity:1}50%{opacity:.45}}.ch-btn[aria-busy=\"true\"]{cursor:wait;animation:ch-busy-pulse 1s ease-in-out infinite}.ch-btn-primary{background:var(--ch-primary,#3d8bff);color:#fff}.ch-btn-success{background:var(--ch-success,#1a7f37);color:#fff}.ch-btn-danger{background:var(--ch-danger,#a00);color:#fff}.ch-btn-block{display:block;width:100%}.ch-status-ok{color:#3dd68c}.ch-status-err{color:#f07178}.ch-panel,.ch-ui{color-scheme:dark}.ch-panel .ch-btn,.ch-ui .ch-btn{color:#e8eaed !important;background-color:#1e232b !important;-webkit-text-fill-color:#e8eaed;border:1px solid #5c6778}.ch-panel .ch-btn-primary,.ch-ui .ch-btn-primary{color:#fff !important;background-color:#1558c0 !important;-webkit-text-fill-color:#fff;border-color:#1558c0}.ch-panel .ch-btn-success,.ch-ui .ch-btn-success{color:#fff !important;background-color:#146c2e !important;-webkit-text-fill-color:#fff;border-color:#146c2e}.ch-panel .ch-btn-danger,.ch-ui .ch-btn-danger{color:#fff !important;background-color:#9b1c1c !important;-webkit-text-fill-color:#fff;border-color:#9b1c1c}";
    (document.head || document.documentElement).appendChild(s);
  }

  const toolsBase =
    window.__CH_BASE__ ||
    (document.currentScript && document.currentScript.src
      ? document.currentScript.src.replace(/[^/]*$/, '')
      : new URL('tools/', location.href).href);

  const BAD = 'script,style,noscript,svg,template,head,[data-ch],[data-tx],[data-tp],[data-cards]';

  const el = (tag, css, text, on) => {
    const e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text != null) e.textContent = text;
    if (on) e.onclick = on;
    return e;
  };
  const btnClass = (kind) =>
    kind === 'primary' || kind === 'on'
      ? 'ch-btn ch-btn-primary'
      : kind === 'success'
        ? 'ch-btn ch-btn-success'
        : kind === 'danger'
          ? 'ch-btn ch-btn-danger'
          : 'ch-btn';
  const btn = (label, kind, on) => {
    const b = el('button', '', label, on);
    b.type = 'button';
    b.className = btnClass(kind);
    return b;
  };


  const txt = (n) => (n.textContent || '').replace(/\s+/g, ' ').trim();
  const parseRuNumber = (raw) => {
    const s = String(raw || '')
      .trim()
      .replace(/\s/g, '')
      .replace(/₽/g, '')
      .replace(/%/g, '')
      .replace(/,/g, '.');
    if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  };
  const looksLikeTitle = (text) => {
    const t = String(text || '').trim();
    if (!t || parseRuNumber(t) !== null) return false;
    return t.length >= 3 && /[A-Za-zА-Яа-я]/.test(t);
  };
  const isJunkCell = (raw) => {
    const t = String(raw || '').trim();
    if (!t) return false;
    if (t.length >= 8 && t.startsWith('{') && (/"widgets"/i.test(t) || /"\w+"\s*:/.test(t))) return true;
    if (t.length >= 8 && t.startsWith('[') && t.includes('{') && t.includes('}')) return true;
    if (/^\d([.,]\d+)?[eE][+\-]?\d+$/.test(t) && t.length >= 6) return true;
    if (
      /^(реклама|избранное|в избранное|купить|добавить|показать ещё|ещё|лс|профиль|войти|регистрация|подписка|принять|хорошая цена|распродажа|хит|new|sale|wishlist|новая тема|создать тему|закреплено|важно|объявление|подписаться|отписаться|правила раздела|поиск по разделу|главная|разделы|уведомления|выход|корзина|в корзину|сравнить|каталог|помощь|о сайте|о проекте|наверх|лента|сообщения|личный кабинет|мои темы|мои сообщения|закрыть|меню|навигация|форум|трекер|согласен|принять все|cookie|куки|склад|склады|пункт выдачи|пункты выдачи|самовывоз|доставка|бесплатная доставка|в наличии|нет в наличии|под заказ|забрать сегодня|магазин рядом|выбор покупателей|хит продаж|суперцена|гарантия|рассрочка|кэшбэк|кешбэк|sponsor|sponsored|промо|партнёр|партнер)$/i.test(
        t,
      )
    )
      return true;
    if (/^(стр\.?\s*\d+|страница\s*\d+|\d+\s*из\s*\d+|‹|›|«|»|\.{3}|…)$/i.test(t)) return true;
    return false;
  };
  const isAdCardRow = (cells) => {
    const filled = cells.map((c) => String(c || '').trim()).filter(Boolean);
    if (!filled.length) return true;
    if (filled.some((c) => /^(реклама|sponsor|sponsored|промо|партнёр|партнер|ad|promo)$/i.test(c)))
      return true;
    if (filled.some((c) => /реклама/i.test(c) && c.length <= 48)) return true;
    if (filled.every((c) => isJunkCell(c))) return true;
    const hasTitle = filled.some((c) => looksLikeTitle(c) && c.length >= 8);
    const hasPrice = filled.some((c) => parseRuNumber(c) !== null);
    return !hasTitle && !hasPrice;
  };
  const addCatalogHeader = (rows) => {
    if (!rows.length) return rows;
    const first = String((rows[0] && rows[0][0]) || '').trim();
    if (/^(название|наименование|товар|name|title|item)$/i.test(first)) return rows;
    let hits = 0;
    rows.slice(0, 8).forEach((row) => {
      const title = String((row && row[0]) || '').trim();
      if (!looksLikeTitle(title) || (title.length < 12 && !/\s/.test(title))) return;
      if (row.slice(1).some((c) => parseRuNumber(String(c || '')) !== null || /отзыв/i.test(String(c || ''))))
        hits++;
    });
    if (hits < 2) return rows;
    const width = Math.max(1, ...rows.map((r) => r.length));
    const sample = rows.slice(0, Math.min(8, rows.length));
    const header = [];
    let priceSeen = 0;
    for (let c = 0; c < width; c++) {
      if (c === 0) {
        header.push('Название');
        continue;
      }
      const vals = sample.map((r) => String((r && r[c]) || '').trim()).filter(Boolean);
      if (vals.some((v) => /отзыв/i.test(v))) header.push('Отзывы');
      else if (vals.some((v) => /%$/.test(v))) header.push('Скидка');
      else if (vals.some((v) => /^[1-5]([.,]\d+)?\s*★?$/.test(v) || /^\d+([.,]\d+)?\s*\/\s*5$/.test(v)))
        header.push('Рейтинг');
      else if (vals.filter((v) => parseRuNumber(v) !== null).length >= Math.ceil(vals.length * 0.6)) {
        if (priceSeen === 0) header.push('Цена');
        else if (priceSeen === 1) header.push('Старая цена');
        else header.push('Число ' + (c + 1));
        priceSeen++;
      } else header.push('Колонка ' + (c + 1));
    }
    return [header, ...rows.map((r) => {
      const next = [...r];
      while (next.length < width) next.push('');
      return next;
    })];
  };
  const sig = (e) =>
    e.tagName +
    '.' +
    [...e.classList]
      .filter((c) => !/^(is-|active|selected|hover)/.test(c))
      .slice(0, 4)
      .sort()
      .join('.');

  let lastCards = [];
  const leafTexts = (card) => {
    const leaves = [...card.querySelectorAll('*')].filter(
      (e) => !e.children.length && txt(e) && !e.closest(BAD),
    );
    const out = [];
    for (const n of leaves) {
      const t = txt(n);
      if (!t || isJunkCell(t)) continue;
      if (out[out.length - 1] !== t) out.push(t);
      if (out.length >= 8) break;
    }
    return out;
  };

  const inRegion = (node, region) => {
    if (!region) return true;
    const r = node.getBoundingClientRect();
    const cx = r.left + r.width / 2 + scrollX;
    const cy = r.top + r.height / 2 + scrollY;
    return cx >= region.x1 && cx <= region.x2 && cy >= region.y1 && cy <= region.y2;
  };

  const findCards = (region) => {
    const groups = {};
    document.querySelectorAll('body *').forEach((p) => {
      if (p.closest(BAD) || p.children.length < 3) return;
      if (region && !inRegion(p, region)) return;
      const buckets = {};
      [...p.children].forEach((c) => {
        if (!txt(c)) return;
        const s = sig(c);
        (buckets[s] ||= []).push(c);
      });
      Object.values(buckets).forEach((list) => {
        if (list.length < 3) return;
        const sample = leafTexts(list[0]);
        if (sample.length < 2 || sample.length > 8) return;
        const key = sig(p) + '|' + sig(list[0]) + '|' + sample.length;
        const score = list.length * sample.length;
        if (!groups[key] || groups[key].score < score) {
          groups[key] = { list, score, cols: sample.length };
        }
      });
    });
    const best = Object.values(groups).sort((a, b) => b.score - a.score)[0];
    if (!best) {
      lastCards = [];
      return [];
    }
    const pairs = best.list.map((card) => {
      const cells = leafTexts(card);
      while (cells.length < best.cols) cells.push('');
      return { card, cells: cells.slice(0, best.cols) };
    });
    const kept = pairs.filter((p) => !isAdCardRow(p.cells));
    lastCards = kept.map((p) => p.card);
    return kept.map((p) => p.cells);
  };

  const ensureStudio = async () => {
    if (window.__CH_Studio?.mount) return window.__CH_Studio;
    const bundled = window.__CH_BUNDLE__?.sources?.['table-studio.js'];
    if (bundled) (0, eval)(bundled);
    else {
      const url = new URL('table-studio.js', toolsBase).href + '?' + Date.now();
      (0, eval)(await (await fetch(url)).text());
    }
    if (!window.__CH_Studio?.mount) throw new Error('Table Studio не загрузился');
    return window.__CH_Studio;
  };

  const root = document.createElement('div');
  root.setAttribute('data-cards', '1');
  root.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:2147483647;font:13px system-ui,sans-serif';
  document.body.appendChild(root);

  let studioApi = null;
  let closeArmed = false;
  const requestClose = () => {
    if (studioApi?.needsExportWarn?.() && !closeArmed) {
      closeArmed = true;
      const msg =
        'Таблицу меняли, Excel ещё не скачан. Нажми «Закрыть» ещё раз — или сначала скачай файл.';
      if (status?.isConnected) status.textContent = msg;
      else if (panelNote?.isConnected) panelNote.textContent = msg;
      setTimeout(() => {
        closeArmed = false;
      }, 5000);
      return;
    }
    window.__cards?.destroy?.();
  };
  const modal = el('div', '');
  modal.className = 'ch-panel ch-panel-studio ch-ui';
  modal.style.display = 'none';
  const studioTitle = el('div', '', 'Карточки');
  studioTitle.className = 'ch-panel-title';
  const status = el('div', '');
  status.className = 'ch-panel-status';
  const view = el('div', '');
  view.className = 'ch-panel-body';
  const rowSave = el('div', '');
  rowSave.className = 'ch-panel-row';

  const hideStudio = () => {
    modal.style.display = 'none';
    studioApi?.destroy?.();
    studioApi = null;
    panel.style.display = 'flex';
  };
  const openRows = async (rows, cardCount) => {
    const n =
      cardCount != null
        ? cardCount
        : rows[0] && /^(название|наименование|товар|name|title)/i.test(String(rows[0][0] || ''))
          ? Math.max(0, rows.length - 1)
          : rows.length;
    status.textContent = `Найдено карточек: ${n}`;
    panel.style.display = 'none';
    modal.style.display = 'flex';
    const Studio = await ensureStudio();
    studioApi?.destroy?.();
    studioApi = Studio.mount(view, {
      rows,
      toolsBase,
      onChange: () => {},
    });
  };

  const panelNote = el('div', 'font-size:12px;color:var(--ch-warn,#e6c07b);line-height:1.35;min-height:1.2em', '');
  const run = async (region) => {
    try {
      const raw = findCards(region);
      lastCards.forEach((n) => {
        n.dataset.chOldOutline = n.style.outline || '';
        n.style.outline = '3px solid var(--ch-primary,#3d8bff)';
      });
      if (!raw.length) {
        lastCards.forEach((n) => {
          n.style.outline = n.dataset.chOldOutline || '';
        });
        panelNote.textContent = 'Карточки не найдены. Выдели область плотнее или открой страницу с плитками.';
        return;
      }
      lastCards.forEach((n) => {
        n.style.outline = n.dataset.chOldOutline || '';
      });
      const rows = addCatalogHeader(raw);
      panelNote.textContent = '';
      await openRows(rows, raw.length);
    } catch (e) {
      panelNote.textContent = e.message || String(e);
    }
  };

  const pickRegion = () => {
    const ov = el(
      'div',
      'position:fixed;inset:0;pointer-events:auto;cursor:crosshair;background:rgba(0,0,0,.08)',
    );
    const box = el(
      'div',
      'position:fixed;border:2px dashed var(--ch-primary,#3d8bff);background:rgba(61,139,255,.12);display:none',
    );
    ov.appendChild(box);
    root.appendChild(ov);
    let s = null;
    const done = () => {
      ov.remove();
      removeEventListener('keydown', esc);
    };
    const esc = (e) => {
      if (e.key === 'Escape') done();
    };
    addEventListener('keydown', esc);
    ov.onmousedown = (e) => {
      s = { x: e.clientX + scrollX, y: e.clientY + scrollY };
      box.style.display = 'block';
    };
    ov.onmousemove = (e) => {
      if (!s) return;
      box.style.left = Math.min(s.x - scrollX, e.clientX) + 'px';
      box.style.top = Math.min(s.y - scrollY, e.clientY) + 'px';
      box.style.width = Math.abs(e.clientX - (s.x - scrollX)) + 'px';
      box.style.height = Math.abs(e.clientY - (s.y - scrollY)) + 'px';
    };
    ov.onmouseup = (e) => {
      if (!s) return;
      const ex = e.clientX + scrollX;
      const ey = e.clientY + scrollY;
      const r = {
        x1: Math.min(s.x, ex),
        x2: Math.max(s.x, ex),
        y1: Math.min(s.y, ey),
        y2: Math.max(s.y, ey),
      };
      done();
      void run(r);
    };
  };

  const downloadExcel = async () => {
    const rows = studioApi?.getRows?.() || [];
    if (!rows.length) {
      status.textContent = 'Нет строк для Excel';
      return;
    }
    if (window.__CH_Studio?.downloadXlsx) {
      const ok = await window.__CH_Studio.downloadXlsx(rows, toolsBase);
      if (ok) {
        studioApi?.markExported?.();
        status.textContent = `Найдено карточек: ${rows.length} · Excel .xlsx`;
        return;
      }
    }
    const esc = (s) =>
      String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const html =
      (window.__CH_Studio?.toExcelHtml && window.__CH_Studio.toExcelHtml(rows)) ||
      '<html><head><meta charset="utf-8"></head><body><table border="1">' +
        rows
          .map((row) => '<tr>' + row.map((c) => `<td>${esc(c)}</td>`).join('') + '</tr>')
          .join('') +
        '</table></body></html>';
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel' }));
    a.href = url;
    a.download =
      window.__CH_Studio?.excelFileName?.(document.title, { fallback: 'карточки', ext: 'xls' }) ||
      'карточки_' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.xls';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    studioApi?.markExported?.();
    status.textContent = `Найдено карточек: ${rows.length} · запасной .xls`;
  };

  const downloadCsv = () => {
    const rows = studioApi?.getRows?.() || [];
    if (!rows.length) {
      status.textContent = 'Нет строк для CSV';
      return;
    }
    if (window.__CH_Studio?.downloadCsvFile) {
      const ok = window.__CH_Studio.downloadCsvFile(rows, 'карточки');
      if (ok) {
        studioApi?.markExported?.();
        status.textContent = `Найдено карточек: ${rows.length} · CSV`;
      }
      return;
    }
    const text = (window.__CH_Studio?.toCsv || ((r) =>
      r.map((row) => row.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\n')))(rows);
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }));
    a.href = url;
    a.download =
      window.__CH_Studio?.excelFileName?.(document.title, { fallback: 'карточки', ext: 'csv' }) ||
      'карточки.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    studioApi?.markExported?.();
    status.textContent = `Найдено карточек: ${rows.length} · CSV`;
  };

  const downloadMarkdown = () => {
    const rows = studioApi?.getRows?.() || [];
    if (!rows.length) {
      status.textContent = 'Нет строк для Markdown';
      return;
    }
    if (window.__CH_Studio?.downloadMarkdownFile) {
      const ok = window.__CH_Studio.downloadMarkdownFile(rows, 'карточки');
      if (ok) {
        studioApi?.markExported?.();
        status.textContent = `Найдено карточек: ${rows.length} · Markdown`;
      }
    }
  };

  const downloadPlainText = () => {
    const rows = studioApi?.getRows?.() || [];
    if (!rows.length) {
      status.textContent = 'Нет строк для текста';
      return;
    }
    if (window.__CH_Studio?.downloadPlainTextFile) {
      const ok = window.__CH_Studio.downloadPlainTextFile(rows, 'карточки');
      if (ok) {
        studioApi?.markExported?.();
        status.textContent = `Найдено карточек: ${rows.length} · текст`;
      }
    }
  };

  const downloadHtml = () => {
    const rows = studioApi?.getRows?.() || [];
    if (!rows.length) {
      status.textContent = 'Нет строк для HTML';
      return;
    }
    if (window.__CH_Studio?.downloadHtmlFile) {
      const ok = window.__CH_Studio.downloadHtmlFile(rows, 'карточки');
      if (ok) {
        studioApi?.markExported?.();
        status.textContent = `Найдено карточек: ${rows.length} · HTML`;
      }
    }
  };

  rowSave.append(
    btn('Скачать Excel', 'success', () => void downloadExcel()),
    btn('Скачать CSV', '', downloadCsv),
    btn('Скачать Markdown', '', downloadMarkdown),
    btn('Скачать текст', '', downloadPlainText),
    btn('Скачать HTML', '', downloadHtml),
    btn('Назад', '', hideStudio),
  );
  modal.append(studioTitle, status, rowSave, view);
  const GEOM_KEY = 'ch-panel-geom:cards-studio';
  const LEGACY_SIZE_KEY = 'ch-panel-size:cards-studio:' + location.host;
  const loadGeom = () => {
    try {
      let raw = JSON.parse(localStorage.getItem(GEOM_KEY) || 'null');
      if (!raw) raw = JSON.parse(localStorage.getItem(LEGACY_SIZE_KEY) || 'null');
      return raw;
    } catch {
      return null;
    }
  };
  const saveGeom = (el) => {
    try {
      const rect = el.getBoundingClientRect();
      localStorage.setItem(
        GEOM_KEY,
        JSON.stringify({
          width: Math.round(rect.width),
          height: Math.round(rect.height),
          left: Math.round(rect.left),
          top: Math.round(rect.top),
        }),
      );
    } catch {
      /* ignore */
    }
  };
  {
    let on = false;
    let sx = 0;
    let sy = 0;
    let ox = 0;
    let oy = 0;
    studioTitle.addEventListener('mousedown', (e) => {
      if (e.target.closest('button,input,a')) return;
      on = true;
      const r = modal.getBoundingClientRect();
      sx = e.clientX;
      sy = e.clientY;
      ox = r.left;
      oy = r.top;
      modal.style.left = ox + 'px';
      modal.style.top = oy + 'px';
      modal.style.right = 'auto';
    });
    addEventListener('mousemove', (e) => {
      if (!on) return;
      modal.style.left = ox + e.clientX - sx + 'px';
      modal.style.top = oy + e.clientY - sy + 'px';
    });
    addEventListener('mouseup', () => {
      if (!on) return;
      on = false;
      const G = window.__ch_panelGeom;
      const rect = modal.getBoundingClientRect();
      const limits = { minW: 420, minH: 280 };
      const s = G.clampSize(rect.width || 420, rect.height || 280, limits);
      const p = G.clampPosition(rect.left, rect.top, s.width, s.height);
      modal.style.left = p.left + 'px';
      modal.style.top = p.top + 'px';
      modal.style.right = 'auto';
      saveGeom(modal);
    });
  }
  const Gm = window.__ch_panelGeom;
  const studioLimits = { minW: 420, minH: 280 };
  const clampSize = (w, h) => Gm.clampSize(w, h, studioLimits);
  const applyStudioClamp = () =>
    Gm.applyTo(modal, studioLimits, { width: 420, height: 280, clearMaxHeight: true });
  try {
      const saved = loadGeom();
      if (saved && saved.width && saved.height) {
        const s = clampSize(+saved.width, +saved.height);
        modal.style.width = s.width + 'px';
        modal.style.height = s.height + 'px';
        modal.style.maxWidth = 'none';
        modal.style.maxHeight = 'none';
      }
      if (saved && Number.isFinite(+saved.left) && Number.isFinite(+saved.top)) {
        const s = clampSize(+saved.width || 420, +saved.height || 280);
        const p = Gm.clampPosition(+saved.left, +saved.top, s.width, s.height);
        modal.style.left = p.left + 'px';
        modal.style.top = p.top + 'px';
        modal.style.right = 'auto';
      }
    } catch {
      /* ignore */
    }
  const unbindStudioVp = Gm.bindViewport(applyStudioClamp);
  applyStudioClamp();
  const grip = el(
    'div',
    'position:absolute;right:0;bottom:0;width:16px;height:16px;cursor:se-resize;z-index:3;' +
      'background:linear-gradient(135deg,transparent 55%,var(--ch-muted,#9aa0a6) 55%);border-radius:0 0 10px 0;opacity:.75',
  );
  grip.setAttribute('data-ch-resize', '1');
  grip.title = 'Потяни за угол — изменить размер окна';
  modal.appendChild(grip);
  let resizing = false;
  let rw = 0;
  let rh = 0;
  let rx = 0;
  let ry = 0;
  grip.addEventListener('mousedown', (event) => {
    event.preventDefault();
    event.stopPropagation();
    resizing = true;
    const rect = modal.getBoundingClientRect();
    rw = rect.width;
    rh = rect.height;
    rx = event.clientX;
    ry = event.clientY;
  });
  const onResizeMove = (event) => {
    if (!resizing) return;
    const next = clampSize(rw + event.clientX - rx, rh + event.clientY - ry);
    modal.style.width = next.width + 'px';
    modal.style.height = next.height + 'px';
    modal.style.maxWidth = 'none';
    modal.style.maxHeight = 'none';
  };
  const onResizeEnd = () => {
    if (!resizing) return;
    resizing = false;
    try {
        saveGeom(modal);
      } catch {
        /* ignore */
      }
  };
  addEventListener('mousemove', onResizeMove);
  addEventListener('mouseup', onResizeEnd);
  root.appendChild(modal);

  const panel = el(
    'div',
    'position:fixed;right:16px;top:16px;pointer-events:auto;background:var(--ch-bg,#171a1f);color:var(--ch-text,#e8eaed);border:1px solid var(--ch-line,#2a3038);border-radius:10px;padding:8px;box-shadow:0 2px 12px rgba(0,0,0,.45);display:flex;flex-direction:column;gap:6px;max-width:280px',
  );
  panel.append(
    el('div', 'font-weight:600', 'Карточки в Excel'),
    panelNote,
    btn('Вся видимая зона', 'primary', () => void run(null)),
    btn('Выделить область', '', pickRegion),
    btn('В меню', '', () => {
      if (studioApi?.needsExportWarn?.() && !closeArmed) {
        closeArmed = true;
        panelNote.textContent =
          'Таблицу меняли, Excel ещё не скачан. Нажми «В меню» ещё раз — или сначала скачай файл.';
        setTimeout(() => {
          closeArmed = false;
        }, 5000);
        return;
      }
      window.__cards.destroy();
      window.__ch_back_to_menu?.();
    }),
    btn('Закрыть', 'danger', () => requestClose()),
  );
  root.appendChild(panel);

  const firstTip = (() => {
    const key = 'ch-first-tip:cards';
    try {
      if (localStorage.getItem(key)) return null;
      localStorage.setItem(key, '1');
    } catch {
      if (window.__ch_tip_cards) return null;
      window.__ch_tip_cards = 1;
    }
    return 'Собери карточки с экрана → правь таблицу → Excel. Esc: закрыть редактор, ещё раз — инструмент.';
  })();
  if (firstTip && !panelNote.textContent) panelNote.textContent = firstTip;

  const isEscKey = (e) => e.key === 'Escape' || e.key === 'Esc' || e.code === 'Escape';
  const onToolEsc = (e) => {
    if (!isEscKey(e)) return;
    if (root.querySelector('[style*="crosshair"]')) return;
    e.preventDefault();
    e.stopPropagation();
    if (modal.style.display === 'flex') {
      hideStudio();
      return;
    }
    requestClose();
  };
  addEventListener('keydown', onToolEsc, true);

  window.__cards = {
    destroy() {
      removeEventListener('keydown', onToolEsc, true);
      unbindStudioVp?.();
      removeEventListener('mousemove', onResizeMove);
      removeEventListener('mouseup', onResizeEnd);
      studioApi?.destroy?.();
      root.remove();
      delete window.__cards;
    },
    _test: { findCards, leafTexts, isAdCardRow, addCatalogHeader },
  };
})();

