(() => {
  window.__tx?.destroy?.();
  window.__cards?.destroy?.();
  window.__ch_shot?.destroy?.();
  window.__tp?.destroy?.();

  const MAXC = 60;
  const MINROWS = 3;
  const BAD = 'script,style,noscript,svg,template';

  let labelValues = false;
  let codeColumn = false;
  let dirty = false;
  let userPickedModes = false;
  let studioApi = null;
  let studioRows = [];

  const toolsBase =
    window.__CH_BASE__ ||
    (document.currentScript && document.currentScript.src
      ? document.currentScript.src.replace(/[^/]*$/, '')
      : new URL('tools/', location.href).href);

  const txt = (e) =>
    (e.innerText || '').trim().replace(/[\t\r\n]+/g, ' ').replace(/\s+/g, ' ');
  const sig = (e) =>
    e.tagName +
    '.' +
    [...e.classList]
      .filter((c) => !/^(is-|active|selected|current|checked)/.test(c))
      .sort()
      .join('.');
  const leaves = (r) =>
    [...r.querySelectorAll('*')].filter(
      (e) => !e.children.length && txt(e) && !e.closest(BAD),
    );
  const esc = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const med = (a) => {
    const s = [...a].sort((x, y) => x - y);
    return s[Math.floor(s.length / 2)] || 0;
  };
  const pad = (rows) => {
    const w = Math.max(0, ...rows.map((r) => r.length));
    return rows.map((r) => {
      const c = [...r];
      while (c.length < w) c.push('');
      return c;
    });
  };
  const fromTable = (t) =>
    pad(
      [...t.rows]
        .map((r) => [...r.cells].map(txt))
        .filter((r) => r.length),
    );
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    return r.width > 20 && r.height > 10;
  };
  const color = (i) => `hsl(${(i * 137.5) % 360} 85% 42%)`;

  const parseRuNumber = (raw) => {
    const s = String(raw || '').trim();
    if (!s || s === '—' || s === '-' || s === '–') return null;
    const cleaned = s.replace(/\s/g, '').replace(/₽/g, '').replace(/%/g, '').replace(/,/g, '.');
    if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
    const n = Number(cleaned);
    return Number.isFinite(n) ? n : null;
  };
  const looksLikeId = (text) => {
    const t = String(text || '').trim();
    if (!t || t.length > 64) return false;
    if (/\s{2,}/.test(t) && t.length > 40) return false;
    if (parseRuNumber(t) !== null) return false;
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t))
      return true;
    return (
      /^[A-ZА-Я]{1,6}[-_]\d[\w.-]*$/i.test(t) ||
      /^[A-Z]{2,}[-_]\d[\w.-]*$/i.test(t) ||
      /^PJ[-_][\w.-]+$/i.test(t) ||
      /^[A-ZА-Я]{2,8}\d{2,8}([.-][\w.-]+)?$/i.test(t) ||
      (/^\d{2,}([-_]\d+){1,4}$/.test(t) && t.length <= 32)
    );
  };
  const looksLikeLooseCode = (text) => {
    const t = String(text || '').trim();
    if (!t || t.length > 16 || /\s/.test(t)) return false;
    if (parseRuNumber(t) !== null || looksLikeId(t)) return false;
    if (!/[A-Za-zА-Яа-я]/.test(t)) return false;
    return /\d/.test(t) || /[-_]/.test(t);
  };
  const looksLikeTitle = (text) => {
    const t = String(text || '').trim();
    if (!t || looksLikeId(t)) return false;
    if (parseRuNumber(t) !== null) return false;
    return t.length >= 3 && /[A-Za-zА-Яа-я]/.test(t);
  };
  const normalizeRows = (input, opts = {}) => {
    const mergeIdRows = opts.mergeIdRows !== false;
    const splitMultilineName = opts.splitMultilineName !== false;
    let merged = 0;
    let splitName = 0;
    let rows = input.map((r) => [...r]);
    let pending = rows.map(() => '');
    if (splitMultilineName) {
      rows = rows.map((row, i) => {
        const first = row[0] || '';
        const parts = first.split(/\r?\n/).map((p) => p.trim()).filter(Boolean);
        if (parts.length < 2) return row;
        const idPart = parts.slice(1).join(' ');
        if (!looksLikeId(idPart)) return row;
        const next = [...row];
        next[0] = parts[0];
        splitName++;
        pending[i] = idPart;
        return next;
      });
    }
    if (mergeIdRows) {
      const out = [];
      const outPending = [];
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const cells = row.map((c) => String(c || '').trim());
        const first = cells[0] || '';
        const idToken =
          (looksLikeId(first) && first) ||
          (cells.slice(1).find((c) => looksLikeId(c)) || '');
        const only = cells.filter(Boolean);
        const looseToken =
          idToken || only.length !== 1 || !looksLikeLooseCode(only[0]) ? '' : only[0];
        const token = idToken || looseToken;
        const prev = out[out.length - 1];
        const nonEmpty = cells.filter(Boolean).length;
        const continuation =
          prev &&
          looksLikeTitle(prev[0] || '') &&
          nonEmpty <= 2 &&
          !!token &&
          !(prev[1] && (looksLikeId(prev[1]) || looksLikeLooseCode(prev[1]))) &&
          !outPending[out.length - 1];
        if (continuation && prev) {
          outPending[out.length - 1] = token;
          for (let c = 0; c < row.length; c++) {
            const v = String(row[c] || '').trim();
            if (!v || v === token) continue;
            while (prev.length <= c) prev.push('');
            if (!String(prev[c] || '').trim()) prev[c] = v;
          }
          merged++;
        } else {
          out.push([...row]);
          outPending.push(pending[i] || '');
        }
      }
      rows = out;
      pending = outPending;
    }
    if (pending.some((id) => id)) {
      rows = rows.map((row, i) => {
        const next = [...row];
        next.splice(1, 0, pending[i] || '');
        return next;
      });
    }
    rows = pad(rows.filter((r) => r.some((c) => String(c).trim())));
    return { rows, meta: { merged, splitName, inputRows: input.length, outputRows: rows.length } };
  };

  const scan = () => {
    const res = [];
    document.querySelectorAll('table').forEach((t) => {
      if (t.closest('[data-tp]') || !visible(t)) return;
      const rows = [...t.rows];
      if (rows.length < 2) return;
      const cols = Math.max(0, ...rows.map((r) => r.cells.length));
      if (cols < 2) return;
      res.push({
        el: t,
        rows: rows.length,
        cols,
        score: rows.length * cols * 1.5,
        get: () => fromTable(t),
      });
    });
    document.querySelectorAll('body *').forEach((p) => {
      if (p.closest('table') || p.closest(BAD) || p.closest('[data-tp]') || p.children.length < MINROWS)
        return;
      const g = {};
      [...p.children].forEach((c) => (g[sig(c)] ||= []).push(c));
      Object.values(g).forEach((list) => {
        if (list.length < MINROWS || list[0].querySelector('table')) return;
        const counts = list.slice(0, 30).map((r) => leaves(r).length);
        const m = med(counts);
        if (m < 2 || m > MAXC) return;
        const cons = counts.filter((c) => Math.abs(c - m) <= 1).length / counts.length;
        if (cons < 0.6) return;
        if (!visible(p)) return;
        res.push({
          el: p,
          rows: list.length,
          cols: m,
          score: Math.round(list.length * m * cons),
          get: () => pad(list.map((r) => leaves(r).map(txt)).filter((r) => r.length)),
        });
      });
    });
    res.sort((a, b) => b.score - a.score);
    const out = [];
    res.forEach((c) => {
      if (!out.some((o) => o.el === c.el || o.el.contains(c.el) || c.el.contains(o.el))) out.push(c);
    });
    return out.slice(0, 12);
  };

  const el = (tag, css, text, on) => {
    const e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text != null) e.textContent = text;
    if (on) e.onclick = on;
    return e;
  };
  const B =
    'pointer-events:auto;cursor:pointer;border:0;border-radius:8px;padding:8px 12px;color:#e8eaed;background:#1e232b;font:600 13px system-ui,sans-serif;margin:0';

  const ensureStudio = async () => {
    if (window.__CH_Studio?.mount) return window.__CH_Studio;
    const bundled = window.__CH_BUNDLE__?.sources?.['table-studio.js'];
    if (bundled) {
      (0, eval)(bundled);
    } else {
      const url = new URL('table-studio.js', toolsBase).href + '?' + Date.now();
      const code = await (await fetch(url)).text();
      (0, eval)(code);
    }
    if (!window.__CH_Studio?.mount) throw new Error('Table Studio не загрузился');
    return window.__CH_Studio;
  };

  const currentRows = () =>
    studioApi?.getExportRows?.() || (studioApi ? studioApi.getRows() : studioRows);

  const downloadExcel = async (rows, name) => {
    if (window.__CH_Studio?.downloadXlsx) {
      const ok = await window.__CH_Studio.downloadXlsx(rows, toolsBase);
      if (ok) return;
    }
    const html = (window.__CH_Studio?.toExcelHtml || ((r) =>
      '<html><head><meta charset="utf-8"></head><body><table border="1">' +
      r.map((row) => '<tr>' + row.map((c) => `<td>${esc(c)}</td>`).join('') + '</tr>').join('') +
      '</table></body></html>'))(rows);
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel' }));
    a.href = url;
    a.download = (name || 'export') + '_' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.xls';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };
  const downloadCsv = () => {
    const rows = currentRows();
    const text = (window.__CH_Studio?.toCsv || ((r) =>
      r.map((row) => row.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\n')))(rows);
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }));
    a.href = url;
    a.download = 'export_' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };
  const copyTSV = async () => {
    const rows = currentRows();
    const s = (window.__CH_Studio?.toTsv || ((r) => r.map((row) => row.join('\t')).join('\n')))(rows);
    try {
      await navigator.clipboard.writeText(s);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = s;
      ta.setAttribute('data-tp', '1');
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    status.textContent = status.textContent.replace(/ · скопировано$/, '') + ' · скопировано';
  };

  const root = document.createElement('div');
  root.id = '__tp_ui';
  root.setAttribute('data-tp', '1');
  root.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:2147483647;font:600 13px sans-serif';
  document.body.appendChild(root);

  let items = [];
  let hidden = false;

  const panel = el(
    'div',
    'position:fixed;right:16px;bottom:16px;pointer-events:auto;background:#171a1f;color:#e8eaed;border:1px solid #2a3038;border-radius:10px;padding:10px;box-shadow:0 4px 24px rgba(0,0,0,.45);display:flex;align-items:center;flex-wrap:wrap;gap:4px',
  );
  const info = el('span', 'color:#e8eaed;margin-right:6px');
  panel.append(
    info,
    el('button', B + ';background:#1a7f37', '⬇ Все в Excel', () => {
      if (!items.length) return;
      const sheets = items.map((it, i) => {
        const raw = it.get();
        const rows = codeColumn ? normalizeRows(raw).rows : raw;
        return { name: 'Таблица ' + (i + 1), rows };
      });
      const fallback = () => {
        if (!confirm('Настоящий Excel не загрузился. Скачать запасной старый файл?')) return;
        let html = '<html><head><meta charset="utf-8"></head><body>';
        sheets.forEach((sheet) => {
          html +=
            `<p><b>${esc(sheet.name)}</b></p><table border="1">` +
            sheet.rows
              .map(
                (r) =>
                  '<tr>' +
                  r.map((c) => `<td>${esc(c)}</td>`).join('') +
                  '</tr>',
              )
              .join('') +
            '</table><br>';
        });
        html += '</body></html>';
        const a = document.createElement('a');
        const url = URL.createObjectURL(new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel' }));
        a.href = url;
        a.download = 'export_all_' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.xls';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      };
      void (async () => {
        try {
          await ensureStudio();
        } catch (_) {}
        if (window.__CH_Studio?.downloadXlsxBook) {
          const ok = await window.__CH_Studio.downloadXlsxBook(sheets, toolsBase);
          if (ok) {
            info.textContent = 'Скачан Excel .xlsx';
            return;
          }
        }
        fallback();
      })();
    }),
    (() => {
      const frames = el('button', B, 'Рамки', () => {
        hidden = !hidden;
        apply();
      });
      frames.title = 'Скрыть или показать обводку найденных таблиц.';
      return frames;
    })(),
    (() => {
      const again = el('button', B, 'Обновить', () => render());
      again.title = 'Найти таблицы на странице ещё раз.';
      return again;
    })(),
    (() => {
      const close = el('button', B + ';background:#a00', 'Закрыть', () => window.__tp.destroy());
      close.title = 'Убрать инструмент.';
      return close;
    })(),
  );
  panel.setAttribute('data-tp', '1');
  root.appendChild(panel);

  const modal = el(
    'div',
    'display:none;position:fixed;left:5%;top:5%;width:90%;height:80%;background:#171a1f;color:#e8eaed;border-radius:10px;box-shadow:0 4px 24px rgba(0,0,0,.6);pointer-events:auto;flex-direction:column;padding:12px;box-sizing:border-box;border:1px solid #2a3038',
  );
  const bar = el('div', 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:8px');
  const status = el('span', 'font-weight:600;margin-right:8px');
  const view = el('div', 'flex:1;overflow:hidden;display:flex;flex-direction:column;min-height:0');
  const paintModes = () => {
    const raw = !codeColumn;
    asIsBtn.style.background = raw ? '#3d8bff' : '#1e232b';
    codeBtn.style.background = codeColumn ? '#3d8bff' : '#1e232b';
  };
  const retune = (fn) => {
    if (dirty && !confirm('Собрать заново? Правки пропадут.')) return;
    userPickedModes = true;
    dirty = false;
    fn();
    if (studioRaw.length) void openStudio(studioRaw, studioTitle, true);
  };
  const asIsBtn = el('button', B, 'Как на странице', () =>
    retune(() => {
      labelValues = false;
      codeColumn = false;
    }),
  );
  const codeBtn = el('button', B, 'Умная вёрстка', () =>
    retune(() => {
      codeColumn = !codeColumn;
    }),
  );
  codeBtn.title =
    'Выравнивает кривую сетку и ставит код в новый столбец, если он нашёлся.';
  paintModes();

  let studioRaw = [];
  let studioTitle = 'Таблица';

  const openStudio = async (raw, title, keepRaw) => {
    if (!keepRaw) {
      studioRaw = raw.map((r) => [...r]);
      dirty = false;
    }
    studioTitle = title || studioTitle || 'Таблица';
    studioRows = pad(studioRaw);
    if (!userPickedModes) {
      codeColumn = JSON.stringify(normalizeRows(studioRaw).rows) !== JSON.stringify(studioRaw);
    }
    if (codeColumn) studioRows = normalizeRows(studioRaw).rows;
    paintModes();
    status.textContent = `${studioTitle}: ${studioRows.length} строк`;
    modal.style.display = 'flex';
    try {
      const Studio = await ensureStudio();
      studioApi?.destroy?.();
      studioApi = Studio.mount(view, {
        rows: studioRows,
        onChange: () => {
          dirty = true;
          status.textContent = `${studioTitle}: правки вручную`;
        },
      });
    } catch (err) {
      view.replaceChildren(el('div', 'color:#f07178;padding:8px', err.message || String(err)));
    }
  };

  const backBtn = el('button', B, 'Назад', () => {
    modal.style.display = 'none';
    studioApi?.destroy?.();
    studioApi = null;
  });
  backBtn.title = 'Вернуться к списку таблиц. Инструмент останется.';
  const rowLook = el('div', 'display:flex;gap:6px;align-items:center;flex-wrap:wrap');
  const rowSave = el('div', 'display:flex;gap:6px;align-items:center;flex-wrap:wrap');
  rowLook.append(backBtn, asIsBtn, codeBtn);
  rowSave.append(el('button', B + ';background:#1a7f37;color:#fff', 'Скачать Excel', () => void downloadExcel(currentRows())),
    el('button', B, 'CSV', downloadCsv),
    el('button', B, 'Копировать в Excel', copyTSV));
  bar.style.flexDirection = 'column';
  bar.style.alignItems = 'stretch';
  bar.append(status, rowLook, rowSave);
  modal.append(bar, view);
  root.appendChild(modal);

  const apply = () =>
    items.forEach((i) => {
      i.el.style.setProperty('outline', hidden ? i.prevOutline : `3px solid ${i.color}`, hidden ? '' : 'important');
      i.el.style.setProperty('outline-offset', hidden ? i.prevOffset : '2px', hidden ? '' : 'important');
      i.badge.style.display = hidden ? 'none' : 'block';
    });

  const clear = () => {
    items.forEach((i) => {
      i.el.style.removeProperty('outline');
      i.el.style.removeProperty('outline-offset');
      if (i.prevOutline) i.el.style.outline = i.prevOutline;
      if (i.prevOffset) i.el.style.outlineOffset = i.prevOffset;
      i.badge.remove();
    });
    items = [];
  };

  const place = () =>
    items.forEach((i) => {
      const r = i.el.getBoundingClientRect();
      const off = r.bottom < 0 || r.top > innerHeight;
      i.badge.style.visibility = off ? 'hidden' : 'visible';
      i.badge.style.left = Math.max(0, r.left) + 'px';
      i.badge.style.top = Math.max(0, r.top - 26) + 'px';
    });

  const render = () => {
    clear();
    items = scan().map((c, k) => {
      c.color = color(k);
      c.prevOutline = c.el.style.outline;
      c.prevOffset = c.el.style.outlineOffset;
      c.badge = el(
        'div',
        `position:fixed;pointer-events:auto;cursor:pointer;background:${c.color};color:#fff;padding:4px 8px;border-radius:5px;box-shadow:0 1px 6px rgba(0,0,0,.4)`,
        'Открыть',
        (e) => {
          e.stopPropagation();
          void openStudio(c.get(), 'Таблица ' + (k + 1));
        },
      );
      c.badge.title = `${c.rows} строк, ${c.cols} столбцов. Открыть в редакторе.`;
      root.appendChild(c.badge);
      return c;
    });
    info.textContent = 'Таблиц: ' + items.length;
    apply();
    place();
  };

  let raf = 0;
  const onMove = () => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(place);
  };
  addEventListener('scroll', onMove, true);
  addEventListener('resize', onMove);
  const timer = setInterval(place, 700);

  const isEscKey = (e) => e.key === 'Escape' || e.key === 'Esc' || e.code === 'Escape';
  const onToolEsc = (e) => {
    if (!isEscKey(e)) return;
    e.preventDefault();
    e.stopPropagation();
    if (modal.style.display === 'flex') {
      modal.style.display = 'none';
      studioApi?.destroy?.();
      studioApi = null;
      return;
    }
    window.__tp?.destroy?.();
  };
  addEventListener('keydown', onToolEsc, true);

  window.__tp = {
    destroy() {
      removeEventListener('keydown', onToolEsc, true);
      clear();
      studioApi?.destroy?.();
      root.remove();
      clearInterval(timer);
      removeEventListener('scroll', onMove, true);
      removeEventListener('resize', onMove);
      delete window.__tp;
    },
    _test: { normalizeRows, looksLikeId, looksLikeTitle },
  };
  render();
})();
