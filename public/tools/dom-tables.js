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
  window.__cards?.destroy?.();
  window.__ch_shot?.destroy?.();
  window.__tp?.destroy?.();
  if (!document.getElementById('ch-tokens')) {
    const s = document.createElement('style');
    s.id = 'ch-tokens';
    s.textContent = ":root,.ch-ui{--ch-bg:#171a1f;--ch-surface:#1e232b;--ch-text:#e8eaed;--ch-muted:#9aa0a6;--ch-line:#2a3038;--ch-primary:#3d8bff;--ch-success:#1a7f37;--ch-danger:#a00;--ch-focus:#8ab4f8;--ch-warn:#e6c07b;--ch-radius:10px;--ch-space:8px;--ch-font:system-ui,\"Segoe UI\",sans-serif;--ch-shadow:0 8px 28px rgba(0,0,0,.45)}.ch-panel{position:fixed;right:16px;top:16px;pointer-events:auto;background:var(--ch-bg,#171a1f);color:var(--ch-text,#e8eaed);border:1px solid var(--ch-line,#2a3038);border-radius:var(--ch-radius,10px);padding:12px;box-shadow:var(--ch-shadow,0 8px 28px rgba(0,0,0,.45));display:flex;flex-direction:column;gap:8px;min-width:min(280px,calc(100vw - 32px));max-width:min(340px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:hidden;font:14px/1.4 var(--ch-font,system-ui,sans-serif);z-index:2147483647;box-sizing:border-box}.ch-panel-title{font-weight:600;font-size:14px;line-height:1.3;cursor:move;flex-shrink:0}.ch-panel-status{font-size:13px;color:var(--ch-muted,#9aa0a6);min-height:1.2em;overflow-wrap:anywhere;flex-shrink:0}.ch-panel-actions{display:flex;flex-direction:column;gap:6px;flex-shrink:0;overflow:auto;min-height:0}.ch-panel-footer{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px;flex-shrink:0}.ch-panel-progress{height:8px;border-radius:999px;background:var(--ch-line,#2a3038);overflow:hidden;visibility:hidden;flex-shrink:0}.ch-panel-tip{font-size:11px;color:var(--ch-muted,#9aa0a6);line-height:1.35}.ch-panel-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.ch-panel-wide{min-width:360px;max-width:min(560px,92vw);width:min(560px,92vw);max-height:80vh}.ch-panel-studio{width:min(92vw,960px);height:min(86vh,720px);max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);min-width:min(420px,92vw)}.ch-panel-body{flex:1;overflow:hidden;display:flex;flex-direction:column;min-height:0}.ch-btn{pointer-events:auto;cursor:pointer;border:0;border-radius:8px;padding:8px 12px;color:var(--ch-text,#e8eaed);background:var(--ch-surface,#1e232b);font:600 13px var(--ch-font,system-ui,sans-serif);margin:0;min-height:32px;min-width:32px;box-sizing:border-box;text-align:left}.ch-btn:hover{filter:brightness(1.08)}.ch-btn:active{filter:brightness(0.95)}.ch-btn:disabled,.ch-btn[aria-disabled=\"true\"]{opacity:.45;cursor:not-allowed;filter:none}@keyframes ch-busy-pulse{0%,100%{opacity:1}50%{opacity:.45}}.ch-btn[aria-busy=\"true\"]{cursor:wait;animation:ch-busy-pulse 1s ease-in-out infinite}.ch-btn-primary{background:var(--ch-primary,#3d8bff);color:#fff}.ch-btn-success{background:var(--ch-success,#1a7f37);color:#fff}.ch-btn-danger{background:var(--ch-danger,#a00);color:#fff}.ch-btn-block{display:block;width:100%}.ch-status-ok{color:#3dd68c}.ch-status-err{color:#f07178}.ch-panel,.ch-ui{color-scheme:dark}.ch-panel .ch-btn,.ch-ui .ch-btn{color:#e8eaed !important;background-color:#1e232b !important;-webkit-text-fill-color:#e8eaed;border:1px solid #5c6778}.ch-panel .ch-btn-primary,.ch-ui .ch-btn-primary{color:#fff !important;background-color:#1558c0 !important;-webkit-text-fill-color:#fff;border-color:#1558c0}.ch-panel .ch-btn-success,.ch-ui .ch-btn-success{color:#fff !important;background-color:#146c2e !important;-webkit-text-fill-color:#fff;border-color:#146c2e}.ch-panel .ch-btn-danger,.ch-ui .ch-btn-danger{color:#fff !important;background-color:#9b1c1c !important;-webkit-text-fill-color:#fff;border-color:#9b1c1c}";
    (document.head || document.documentElement).appendChild(s);
  }

  const MAXC = 60;
  const MINROWS = 3;
  const BAD = 'script,style,noscript,svg,template';
  const NAV_TAGS = { nav: 1, aside: 1 };
  const NAV_ROLES = /^(navigation|complementary|menubar|menu|tree|tablist|directory)$/i;
  const NAV_NAMES =
    /(^|[\s_-])(sidebar|side-bar|sidenav|side-nav|side-menu|left-menu|left-nav|main-nav|site-nav|nav-menu|menu-list|category-nav|categories|breadcrumb|breadcrumbs)([\s_-]|$)/i;
  const isNavChromeRoot = (el) => {
    if (!el || !el.tagName) return false;
    if (NAV_TAGS[el.tagName.toLowerCase()]) return true;
    if (NAV_ROLES.test(el.getAttribute('role') || '')) return true;
    const names = `${typeof el.className === 'string' ? el.className : ''} ${el.id || ''}`;
    return !!(names.trim() && NAV_NAMES.test(names));
  };
  const isInsidePageNavChrome = (el) => {
    let cur = el;
    let guard = 0;
    while (cur && guard++ < 20) {
      if (isNavChromeRoot(cur)) return true;
      cur = cur.parentElement;
    }
    return false;
  };
  const looksLikeSideMenuList = (el) => {
    if (!el || !el.getBoundingClientRect) return false;
    const rect = el.getBoundingClientRect();
    if (rect.width < 40 || rect.width > 340) return false;
    const vw = window.innerWidth || 0;
    if (vw > 0 && rect.left > vw * 0.42) return false;
    const links = el.querySelectorAll('a');
    if (links.length < 4) return false;
    const items = el.querySelectorAll('li, [role="listitem"]');
    if (items.length >= 4 && links.length >= Math.ceil(items.length * 0.55)) return true;
    if (links.length >= 6 && !el.querySelector('table, [role="grid"], [role="table"]')) {
      const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (/₽|€|\$|\d[\d\s]{2,}/.test(text) && text.length > 120) return false;
      return true;
    }
    return false;
  };
  const shouldSkipNavCapture = (el) => isInsidePageNavChrome(el) || looksLikeSideMenuList(el);
  const PRINT_ONLY_NAMES =
    /(^|[\s_-])(print-only|only-print|for-print|print-version|version-print|printable|print-area|print-content|print-view|view-print|media-print)([\s_-]|$)/i;
  const PRINT_LABEL =
    /версия\s+для\s+печати|version\s+for\s+print|printable\s+version|print\s+version|для\s+печати/i;
  const isPrintOnlyRoot = (el) => {
    if (!el || !el.tagName) return false;
    const names = `${typeof el.className === 'string' ? el.className : ''} ${el.id || ''}`;
    if (names.trim() && PRINT_ONLY_NAMES.test(names)) return true;
    const label = `${el.getAttribute('aria-label') || ''} ${el.getAttribute('title') || ''}`;
    if (PRINT_LABEL.test(label)) return true;
    if (typeof el.className === 'string' && /\bprint\b/i.test(el.className)) {
      try {
        const style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') return true;
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && (rect.right < 0 || rect.bottom < 0 || rect.left > (window.innerWidth || 0) + 50))
          return true;
      } catch {
        /* ignore */
      }
    }
    return false;
  };
  const isInsidePrintOnly = (el) => {
    let cur = el;
    let guard = 0;
    while (cur && guard++ < 20) {
      if (isPrintOnlyRoot(cur)) return true;
      cur = cur.parentElement;
    }
    return false;
  };
  const shouldSkipPrintCapture = (el) => isInsidePrintOnly(el);

  let labelValues = false;
  let codeColumn = false;
  let dirty = false;
  let userPickedModes = false;
  let studioApi = null;
  let closeArmed = false;
  const requestClose = () => {
    if (studioApi?.needsExportWarn?.() && !closeArmed) {
      closeArmed = true;
      const msg =
        'Таблицу меняли, Excel ещё не скачан. Нажми «Закрыть» ещё раз — или сначала скачай файл.';
      if (status?.isConnected) status.textContent = msg;
      else if (info?.isConnected) info.textContent = msg;
      setTimeout(() => {
        closeArmed = false;
      }, 5000);
      return;
    }
    window.__tp?.destroy?.();
  };
  let studioRows = [];

  const toolsBase =
    window.__CH_BASE__ ||
    (document.currentScript && document.currentScript.src
      ? document.currentScript.src.replace(/[^/]*$/, '')
      : new URL('tools/', location.href).href);

  const txt = (e) =>
    (e.innerText || e.textContent || '').trim().replace(/[\t\r\n]+/g, ' ').replace(/\s+/g, ' ');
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
  const fromTableWithSpans = (table) => {
    const matrix = [];
    const filled = [];
    const ensure = (r, c) => {
      while (matrix.length <= r) {
        matrix.push([]);
        filled.push([]);
      }
      while (matrix[r].length <= c) {
        matrix[r].push('');
        filled[r].push(false);
      }
    };
    const nextFree = (r) => {
      ensure(r, 0);
      let c = 0;
      while (filled[r][c]) c++;
      ensure(r, c);
      return c;
    };
    [...table.rows].forEach((tr, r) => {
      for (const cell of [...tr.cells]) {
        const cs = Math.max(1, cell.colSpan || 1);
        const rs = Math.max(1, cell.rowSpan || 1);
        const text = txt(cell);
        const c0 = nextFree(r);
        for (let dr = 0; dr < rs; dr++) {
          for (let dc = 0; dc < cs; dc++) {
            ensure(r + dr, c0 + dc);
            filled[r + dr][c0 + dc] = true;
            if (dr === 0 && dc === 0) matrix[r + dr][c0 + dc] = text;
          }
        }
      }
    });
    return pad(matrix.filter((row) => row.some((c) => String(c).trim())));
  };
  const fromTableClassic = (t) => {
    const hasSpan = [...t.querySelectorAll('td, th')].some(
      (cell) => cell.colSpan > 1 || cell.rowSpan > 1,
    );
    if (hasSpan) return fromTableWithSpans(t);
    return pad(
      [...t.rows]
        .map((r) => [...r.cells].map(txt))
        .filter((r) => r.length),
    );
  };
  const colsN = (rows) => (rows.length ? Math.max(...rows.map((r) => r.length)) : 0);
  const isNumberPiece = (text) => {
    const s = String(text || '').trim();
    return /\d/.test(s) && /^[\d\s.,%+\-–—]+$/.test(s);
  };
  const glueNumberPieces = (prev, next) => {
    if (!isNumberPiece(prev) || !isNumberPiece(next)) return false;
    const left = String(prev).trim();
    const right = String(next).trim();
    if (/^[,.]/.test(right) || /[,.]$/.test(left)) return true;
    return /^\d{1,2}$/.test(left) && /^\d{3}(?:[,.]\d+)?%?$/.test(right);
  };
  const joinFragmentText = (prev, next) =>
    glueNumberPieces(prev, next) ? String(prev) + String(next) : String(prev) + ' ' + String(next);
  /** Spatial fragments → grid (same idea as core buildGrid). */
  const buildGrid = (frags, mergePx = 6, gapPx = 14) => {
    if (!frags.length) return [];
    const hs = frags.map((f) => f.h).sort((a, b) => a - b);
    const tol = hs[Math.floor(hs.length / 2)] * 0.6;
    const sorted = [...frags].sort((a, b) => a.y - b.y);
    const rows = [];
    sorted.forEach((f) => {
      const last = rows[rows.length - 1];
      if (last && Math.abs(f.y - last.y) <= tol) {
        last.items.push(f);
        last.y = (last.y * (last.items.length - 1) + f.y) / last.items.length;
      } else rows.push({ y: f.y, items: [f] });
    });
    rows.forEach((r) => {
      r.items.sort((a, b) => a.x1 - b.x1);
      const merged = [];
      r.items.forEach((it) => {
        const prev = merged[merged.length - 1];
        if (prev && it.x1 - prev.x2 <= mergePx) {
          prev.t = joinFragmentText(prev.t, it.t);
          prev.x2 = Math.max(prev.x2, it.x2);
        } else merged.push({ ...it });
      });
      r.items = merged;
    });
    const all = rows.flatMap((r) => r.items);
    const minX = Math.floor(Math.min(...all.map((i) => i.x1)));
    const maxX = Math.ceil(Math.max(...all.map((i) => i.x2)));
    const W = Math.max(1, maxX - minX);
    const diff = new Int32Array(W + 3);
    all
      .filter((x) => x.x2 - x.x1 <= 0.6 * W)
      .forEach((i) => {
        diff[Math.max(0, Math.floor(i.x1 - minX))]++;
        diff[Math.min(W + 1, Math.ceil(i.x2 - minX) + 1)]--;
      });
    const thr = Math.floor(rows.length * 0.05);
    const cuts = [];
    let c = 0;
    let runStart = -1;
    for (let x = 0; x <= W; x++) {
      c += diff[x];
      if (c <= thr) {
        if (runStart < 0) runStart = x;
      } else if (runStart >= 0) {
        if (runStart > 0 && x - runStart >= gapPx) cuts.push(minX + (runStart + x) / 2);
        runStart = -1;
      }
    }
    const colOf = (it) => {
      const x = it.x2 - it.x1 > 0.6 * W ? it.x1 : (it.x1 + it.x2) / 2;
      let k = 0;
      while (k < cuts.length && cuts[k] < x) k++;
      return k;
    };
    const N = cuts.length + 1;
    return rows
      .map((r) => {
        const cells = Array(N).fill('');
        r.items.forEach((it) => {
          const k = colOf(it);
          cells[k] = cells[k] ? joinFragmentText(cells[k], it.t) : it.t;
        });
        return cells;
      })
      .filter((r) => r.some((cell) => cell));
  };
  const fragmentsFromTable = (t) => {
    const out = [];
    leaves(t).forEach((el) => {
      const t0 = txt(el);
      if (!t0) return;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      out.push({
        t: t0,
        x1: r.left,
        x2: r.right,
        y: (r.top + r.bottom) / 2,
        h: Math.max(1, r.height),
      });
    });
    return out;
  };
  /**
   * Real &lt;table&gt;: use cells; if one/few columns in markup but many on screen,
   * rebuild from leaf positions (§7.9).
   */
  const fromTable = (t) => {
    const classic = fromTableClassic(t);
    const classicCols = colsN(classic);
    const frags = fragmentsFromTable(t);
    if (frags.length >= 6 && classicCols <= 2) {
      const spatial = buildGrid(frags);
      if (colsN(spatial) > classicCols && spatial.length >= 1) {
        return { rows: spatial, hint: 'В коде мало колонок, на экране больше — собрали по расположению' };
      }
    }
    return { rows: classic, hint: '' };
  };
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
  const looksLikeRecordId = (text, allowBareNumber) => {
    const t = String(text || '')
      .replace(/[\u00a0\u202f]/g, ' ')
      .trim();
    if (!t || t.length > 40 || /\s/.test(t)) return false;
    if (looksLikeId(t)) return true;
    if (parseRuNumber(t) !== null && !/[A-Za-zА-Яа-яЁё]/.test(t)) {
      return !!allowBareNumber && /^\d{5,12}$/.test(t);
    }
    return /^[A-Za-zА-Яа-яЁё]{1,8}\d{2,}(?:[-_.][A-Za-z0-9][\w.-]*)?$/.test(t);
  };
  const splitNameAndId = (text) => {
    const raw = String(text || '')
      .replace(/[\u00a0\u202f]/g, ' ')
      .trim();
    if (!raw) return null;
    const lines = raw
      .split(/\r?\n/)
      .map((line) => line.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    if (lines.length >= 2) {
      const name = lines[0];
      if (!looksLikeTitle(name)) return null;
      const idIdx = lines.slice(1).findIndex((line) => looksLikeRecordId(line, true));
      if (idIdx < 0) return null;
      return {
        name,
        id: lines[idIdx + 1],
        extra: lines
          .slice(1)
          .filter((_, index) => index !== idIdx)
          .join(' ')
          .trim(),
      };
    }
    const paren = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(raw);
    if (paren && looksLikeTitle(paren[1].trim()) && looksLikeRecordId(paren[2].trim(), true)) {
      return { name: paren[1].trim(), id: paren[2].trim(), extra: '' };
    }
    const bits = raw.split(/\s+/);
    if (bits.length >= 2 && looksLikeRecordId(bits[bits.length - 1], false)) {
      const name = bits.slice(0, -1).join(' ');
      if (looksLikeTitle(name)) return { name, id: bits[bits.length - 1], extra: '' };
    }
    return null;
  };
  const shapeRecordGrid = (input) => {
    const source = (input || []).map((row) => (row || []).map((cell) => String(cell ?? '')));
    if (!source.length) return { rows: source, shaped: false, note: '' };
    const rows = pad(source);
    const filled = (row) => row.map((cell) => String(cell || '').trim()).filter(Boolean);
    const ratio = (row) => {
      const cells = filled(row);
      return cells.length ? cells.filter((cell) => parseRuNumber(cell) !== null).length / cells.length : 0;
    };
    const headerLike = (row, following) => {
      const cells = filled(row);
      if (cells.length < 2 || ratio(row) > 0.34 || cells.some((cell) => cell.length > 42)) return false;
      if (splitNameAndId(String(row[0] || ''))) return false;
      const next = following.find((item) => filled(item).length);
      if (!next) return false;
      if (ratio(next) >= 0.25) return true;
      const head = String(row[0] || '').trim();
      const first = String(next[0] || '').trim();
      return !!(
        head &&
        first &&
        (looksLikeRecordId(first, true) || looksLikeTitle(first)) &&
        (/^(id|код|название|имя|раздел|наименование|задача)$/i.test(head) ||
          (head.length <= 24 && head.length < first.length))
      );
    };
    const sectionRow = (row) => {
      const cells = filled(row);
      return (
        cells.length === 1 &&
        cells[0].length <= 80 &&
        parseRuNumber(cells[0]) === null &&
        !looksLikeRecordId(cells[0], true) &&
        looksLikeTitle(cells[0])
      );
    };
    const headerIdx = rows.length >= 2 && headerLike(rows[0], rows.slice(1)) ? 0 : -1;
    const body = rows.slice(headerIdx + 1);
    if (!body.length) return { rows, shaped: false, note: '' };
    const flags = body.map(sectionRow);
    const useSections = flags.filter(Boolean).length >= 1 && body.length - flags.filter(Boolean).length >= 2;
    let section = '';
    const data = [];
    body.forEach((row, index) => {
      if (useSections && flags[index]) {
        section = filled(row)[0] || section;
        return;
      }
      data.push({ row, section: useSections ? section : '' });
    });
    if (!data.length) return { rows, shaped: false, note: '' };
    const dataRows = data.map((item) => item.row);
    let nameIdx = 0;
    let bestScore = -1;
    const nameWidth = Math.max(0, ...dataRows.map((row) => row.length));
    for (let col = 0; col < Math.min(nameWidth, 4); col++) {
      const titles = dataRows
        .map((row) => String(row[col] || '').trim())
        .filter((value) => value && (looksLikeTitle(value) || splitNameAndId(value))).length;
      if (titles > bestScore) {
        bestScore = titles;
        nameIdx = col;
      }
    }
    const idCol = (() => {
      const values = dataRows.map((row) => String(row[nameIdx + 1] || '').trim()).filter(Boolean);
      if (!values.length) return -1;
      const hits = values.filter((value) => looksLikeRecordId(value, false)).length;
      return hits >= Math.ceil(values.length * 0.6) ? nameIdx + 1 : -1;
    })();
    const splits = dataRows.map((row) => splitNameAndId(String(row[nameIdx] || '')));
    const splitHits = splits.filter((item, index) => item && (idCol < 0 || !String(dataRows[index][idCol] || '').trim()))
      .length;
    const useSplit = splitHits >= 1 && splitHits >= Math.ceil(data.length * 0.4);
    const useId = idCol >= 0 || useSplit;
    if (!useId && !useSections) return { rows, shaped: false, note: '' };
    const header = headerIdx >= 0 ? rows[headerIdx] : null;
    const restIndexes = [];
    for (let col = 0; col < rows[0].length; col++) {
      if (col !== nameIdx && col !== idCol) restIndexes.push(col);
    }
    const head = []
      .concat(useId ? ['ID'] : [])
      .concat([header ? String(header[nameIdx] || '').trim() || 'Название' : 'Название'])
      .concat(useSections ? ['Раздел'] : [])
      .concat(header ? restIndexes.map((col) => String(header[col] || '').trim()) : restIndexes.map(() => ''));
    const out = [head];
    data.forEach((item, index) => {
      const split = useSplit ? splits[index] : null;
      let id = idCol >= 0 ? String(item.row[idCol] || '').trim() : '';
      let name = String(item.row[nameIdx] || '').trim();
      if (split && !id) {
        id = split.id;
        name = split.name;
      } else if (split && id) name = split.name || name;
      out.push(
        []
          .concat(useId ? [id] : [])
          .concat([name])
          .concat(useSections ? [item.section] : [])
          .concat(restIndexes.map((col) => String(item.row[col] || '').trim())),
      );
    });
    return {
      rows: pad(out),
      shaped: true,
      note: [useId ? 'ID в первом столбце, затем название' : '', useSections ? 'разделы в своём столбце' : '']
        .filter(Boolean)
        .join('. '),
    };
  };
  const looksLikeMetricCell = (text) => {
    const t = String(text || '').trim();
    if (!t) return false;
    if (parseRuNumber(t) !== null) return true;
    if (/^\d([.,]\d+)?\s*★?$/.test(t)) return true;
    if (/^\d+([.,]\d+)?\s*\/\s*5$/.test(t)) return true;
    if (/^\d+[\s\u00a0]*(отзыв|ответ|сообщ|коммент|сид|пир|скачиван)/i.test(t)) return true;
    if (/^-?\d+\s*%$/.test(t)) return true;
    if (/^\d+([.,]\d+)?\s*(б|байт|bytes?|kb|mb|gb|tb|кб|мб|гб|тб)\.?$/i.test(t)) return true;
    if (/^(вчера|сегодня|завтра)$/i.test(t)) return true;
    if (/^\d{1,2}[./]\d{1,2}([./]\d{2,4})?$/.test(t)) return true;
    if (/^\d+\s*(мин|час|ч|дн|день|дня|дней|нед)[а-я]*\.?$/i.test(t)) return true;
    return false;
  };
  const looksLikeAuthorToken = (text) => {
    const t = String(text || '').trim();
    if (!t || t.length < 2 || t.length > 32) return false;
    if (parseRuNumber(t) !== null) return false;
    if (/\s/.test(t)) return false;
    if (/^@[\w.-]{2,30}$/i.test(t)) return true;
    if (looksLikeId(t) && /[A-Za-zА-Яа-яёЁ]/.test(t) && t.length <= 24) return true;
    if (looksLikeId(t)) return false;
    if (!/^[\wА-Яа-яёЁ][\wА-Яа-яёЁ._-]{1,31}$/u.test(t)) return false;
    if (!/[A-Za-zА-Яа-яёЁ]/.test(t)) return false;
    if (/^[A-ZА-ЯЁ]{2,12}$/u.test(t)) return false;
    if (/[0-9._-]/.test(t)) return true;
    if (/[a-zа-яё][A-ZА-ЯЁ]/u.test(t)) return true;
    return false;
  };
  const titleLooksLikeTopic = (text) => {
    const t = String(text || '').trim();
    return t.length >= 16 && /\s/.test(t);
  };
  const isTopicContinuationRow = (row, prevTitle) => {
    const cells = row.map((c) => String(c || '').trim()).filter(Boolean);
    if (!cells.length || cells.length > 6) return false;
    if (looksLikeId(cells[0] || '')) return false;
    if (cells.every(looksLikeMetricCell)) return true;
    if (!titleLooksLikeTopic(prevTitle)) return false;
    return cells.every((c) => looksLikeMetricCell(c) || looksLikeAuthorToken(c));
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
  const normalizeRows = (input, opts = {}) => {
    const mergeIdRows = opts.mergeIdRows !== false;
    const splitMultilineName = opts.splitMultilineName !== false;
    const scrubJunk = opts.scrubJunk !== false;
    const mergeMetricRows = opts.mergeMetricRows !== false;
    let merged = 0;
    let splitName = 0;
    let rows = input.map((r) => [...r]);
    let pending = rows.map(() => '');
    if (scrubJunk) {
      rows = rows
        .map((row) => {
          const cleaned = row.map((cell) => (isJunkCell(cell) ? '' : cell));
          const out = [];
          for (const raw of cleaned) {
            const cell = String(raw || '').trim();
            const prev = [...out].reverse().find((c) => String(c).trim()) || '';
            if (
              (/^(₽|руб\.?|р\.?|\$|€|£)$/i.test(cell) || /^(₽\s*вместо|вместо|\/)$/i.test(cell)) &&
              prev &&
              parseRuNumber(prev) !== null
            ) {
              continue;
            }
            out.push(raw);
          }
          return out;
        })
        .filter((row) => row.some((c) => String(c).trim()));
      pending = rows.map(() => '');
    }
    if (splitMultilineName) {
      rows = rows.map((row, i) => {
        const first = row[0] || '';
        const parts = first.split(/\r?\n/).map((p) => p.trim()).filter(Boolean);
        if (parts.length < 2) return row;
        const name = parts[0] || '';
        const idIdx = parts.slice(1).findIndex((p) => looksLikeId(p));
        if (idIdx < 0) {
          const joined = parts.slice(1).join(' ');
          if (!looksLikeId(joined)) return row;
          const next = [...row];
          next[0] = name;
          splitName++;
          pending[i] = joined;
          return next;
        }
        const rest = parts.slice(1);
        const idPart = rest[idIdx];
        const status = rest.filter((_, j) => j !== idIdx).join(' ').trim();
        const next = [...row];
        next[0] = name;
        if (status) {
          let placed = false;
          for (let c = 1; c < next.length; c++) {
            if (!String(next[c] || '').trim()) {
              next[c] = status;
              placed = true;
              break;
            }
          }
          if (!placed) next.push(status);
        }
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
    if (mergeMetricRows) {
      const out = [];
      const outPending = [];
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        const prev = out[out.length - 1];
        if (prev && looksLikeTitle(prev[0] || '') && isTopicContinuationRow(row, prev[0] || '')) {
          const values = row.map((c) => String(c || '').trim()).filter(Boolean);
          for (const v of values) {
            let placed = false;
            for (let c = 1; c < Math.max(prev.length, 8); c++) {
              while (prev.length <= c) prev.push('');
              if (!String(prev[c] || '').trim()) {
                prev[c] = v;
                placed = true;
                break;
              }
            }
            if (!placed) prev.push(v);
          }
          merged++;
          continue;
        }
        out.push([...row]);
        outPending.push(pending[i] || '');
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

  const ensureCatalogHeaders = (input) => {
    if (!input || input.length < 2) return { rows: input || [], added: false };
    const first = String(input[0] && input[0][0] ? input[0][0] : '').trim();
    if (/^(название|наименование|товар|name|title|item|тема|subject|код|id|артикул)$/i.test(first)) {
      return { rows: input, added: false };
    }
    const head = input[0] || [];
    const next = input[1] || [];
    const filled = head.filter((c) => String(c || '').trim()).length;
    const numbersInHead = head.filter((c) => parseRuNumber(String(c)) !== null).length;
    const textish = head.filter((c) => looksLikeTitle(String(c))).length;
    const numsNext = next.filter((c) => parseRuNumber(String(c)) !== null).length;
    if (
      filled &&
      !numbersInHead &&
      textish >= 1 &&
      textish >= Math.ceil(filled * 0.5) &&
      numsNext >= 1
    ) {
      return { rows: input, added: false };
    }
    let hits = 0;
    const sample = input.slice(0, Math.min(8, input.length));
    sample.forEach((row) => {
      const title = String(row[0] || '').trim();
      if (!looksLikeTitle(title) || (title.length < 12 && !/\s/.test(title))) return;
      if (
        row.slice(1).some((c) => {
          const t = String(c || '').trim();
          return (
            parseRuNumber(t) !== null ||
            /^\d+[\s\u00a0]*(отзыв|ответ|сообщ|коммент|сид|пир)/i.test(t) ||
            /^\d+([.,]\d+)?\s*(б|байт|kb|mb|gb|tb|кб|мб|гб|тб)/i.test(t) ||
            /^(вчера|сегодня|завтра)$/i.test(t) ||
            /^\d{1,2}[./]\d{1,2}/.test(t) ||
            /%$/.test(t)
          );
        })
      ) {
        hits++;
      }
    });
    if (hits < 2) return { rows: input, added: false };
    const width = Math.max(1, ...input.map((r) => r.length));
    const usedId = sample.some((r) => {
      const c = String(r[1] || '').trim();
      return !!c && (looksLikeId(c) || (/^[A-Za-zА-Яа-я].*\d/.test(c) && c.length <= 16 && !/\s/.test(c)));
    });
    const looksLikeBrandCell = (text) => {
      const t = String(text || '').trim();
      if (!t || t.length > 28) return false;
      if (parseRuNumber(t) !== null) return false;
      if (/отзыв|ответ|сообщ|₽|%/i.test(t)) return false;
      if (/^(вчера|сегодня|завтра)$/i.test(t) || /^\d{1,2}[./]\d{1,2}/.test(t)) return false;
      if (looksLikeAuthorToken(t) && /[0-9._@-]/.test(t)) return false;
      if (t.split(/\s+/).length > 3) return false;
      return /^[A-Za-zА-Яа-яёЁ][A-Za-zА-Яа-яёЁ0-9 .&'-]{1,27}$/u.test(t);
    };
    const isPriceLikeColumn = (col) => {
      const vals = sample.map((r) => String(r[col] || '').trim()).filter(Boolean);
      if (!vals.length) return false;
      if (vals.some((v) => /отзыв|ответ|сообщ|%$/i.test(v))) return false;
      if (vals.some((v) => /^[1-5]([.,]\d+)?\s*★?$/.test(v) || /^\d+([.,]\d+)?\s*\/\s*5$/.test(v)))
        return false;
      return vals.filter((v) => parseRuNumber(v) !== null).length >= Math.ceil(vals.length * 0.6);
    };
    const header = [];
    for (let c = 0; c < width; c++) {
      if (c === 0) {
        header.push('Название');
        continue;
      }
      const vals = sample.map((r) => String(r[c] || '').trim()).filter(Boolean);
      if (vals.some((v) => /отзыв/i.test(v))) header.push('Отзывы');
      else if (vals.some((v) => /(ответ|сообщ|коммент)/i.test(v))) header.push('Ответы');
      else if (vals.some((v) => /(сид|пир|скачиван)/i.test(v))) header.push('Сиды');
      else if (vals.some((v) => /^\d+([.,]\d+)?\s*(б|байт|kb|mb|gb|tb|кб|мб|гб|тб)/i.test(v)))
        header.push('Размер');
      else if (
        vals.some((v) => /^(вчера|сегодня|завтра)$/i.test(v) || /^\d{1,2}[./]\d{1,2}/.test(v))
      )
        header.push('Дата');
      else if (vals.some((v) => /%$/.test(v))) header.push('Скидка');
      else if (
        vals.some((v) => /^[1-5]([.,]\d+)?\s*★?$/.test(v) || /^\d+([.,]\d+)?\s*\/\s*5$/.test(v))
      ) {
        header.push('Рейтинг');
      } else if (
        vals.length >= 2 &&
        vals.filter((v) => looksLikeAuthorToken(v)).length >= Math.ceil(vals.length * 0.6)
      ) {
        header.push('Автор');
      } else if (
        vals.length >= 2 &&
        vals.filter((v) => looksLikeBrandCell(v)).length >= Math.ceil(vals.length * 0.6)
      ) {
        header.push('Бренд');
      } else if (c === 1 && usedId) header.push('Код');
      else if (vals.some((v) => parseRuNumber(v) !== null)) {
        let priceBefore = 0;
        for (let pc = usedId ? 2 : 1; pc < c; pc++) {
          if (isPriceLikeColumn(pc)) priceBefore++;
        }
        if (isPriceLikeColumn(c)) {
          if (priceBefore === 0) header.push('Цена');
          else if (priceBefore === 1) header.push('Старая цена');
          else header.push('Число ' + (c + 1));
        } else if (c === (usedId ? 2 : 1)) header.push('Цена');
        else header.push('Число ' + (c + 1));
      } else header.push('Колонка ' + (c + 1));
    }
    if (
      header[0] === 'Название' &&
      header.some((h) => h === 'Ответы' || h === 'Дата' || h === 'Размер' || h === 'Сиды' || h === 'Автор')
    ) {
      header[0] = 'Тема';
    }
    const padded = input.map((r) => {
      const nextRow = [...r];
      while (nextRow.length < width) nextRow.push('');
      return nextRow;
    });
    return { rows: [header, ...padded], added: true };
  };

  const gridIsThin = (rows) => {
    const cells = [];
    (rows || []).forEach((row) => {
      (row || []).forEach((cell) => {
        const text = String(cell || '').trim();
        if (text) cells.push(text);
      });
    });
    if (cells.length < 2) return true;
    const rich = cells.filter((text) => text.length >= 12 && /[A-Za-zА-Яа-я]/.test(text));
    if (rich.length >= 2) return false;
    const tiny = cells.filter((text) => text.length <= 4);
    return tiny.length >= cells.length * 0.7;
  };
  /**
   * Column board: a header row, a name on the left, cards stacked in the other columns.
   * The name is only on the first row of that group. Later cards keep an empty name cell.
   */
  const fromLaneBoard = (root) => {
    if (!root || !root.querySelectorAll || root.closest?.('table, [data-tp]')) return null;
    const nodes = [root, ...root.querySelectorAll('div, section, article, li, p, h2, h3, h4, header')];
    const boxes = [];
    nodes.forEach((node) => {
      if (node.closest?.('[data-tp]')) return;
      const rect = node.getBoundingClientRect();
      const text = txt(node);
      if (rect.width < 28 || rect.height < 12 || !text) return;
      boxes.push({ node, rect, text });
    });
    if (boxes.length < 8) return null;
    const bands = [];
    boxes.forEach((box) => {
      if (box.text.length > 42 || box.rect.height > 64 || box.rect.width > 460) return;
      const y = box.rect.top;
      const band = bands.find((item) => Math.abs(item.y - y) <= 14);
      if (band) {
        band.items.push(box);
        band.y = (band.y * (band.items.length - 1) + y) / band.items.length;
      } else bands.push({ y, items: [box] });
    });
    const headerBand = bands
      .map((band) => ({
        ...band,
        items: [...band.items].sort((a, b) => a.rect.left - b.rect.left),
      }))
      .filter((band) => band.items.length >= 4 && band.items.length <= 8)
      .sort((a, b) => b.items.length - a.items.length || a.y - b.y)[0];
    if (!headerBand) return null;
    const headers = headerBand.items.filter((box, index, list) => {
      const prev = list[index - 1];
      return !prev || box.rect.left > prev.rect.left + 24;
    });
    if (headers.length < 4) return null;
    const headerBottom = Math.max(...headers.map((box) => box.rect.bottom));
    const cols = headers.map((box, index) => {
      const prev = headers[index - 1];
      const next = headers[index + 1];
      const left = prev ? (prev.rect.right + box.rect.left) / 2 : box.rect.left - 8;
      const right = next ? (box.rect.right + next.rect.left) / 2 : box.rect.right + 80;
      return { left, right, title: box.text };
    });
    const columnOf = (rect) => {
      const x = (rect.left + rect.right) / 2;
      let best = 0;
      let bestDist = Infinity;
      cols.forEach((col, index) => {
        const mid = (col.left + col.right) / 2;
        const dist = Math.abs(x - mid);
        if (x >= col.left - 8 && x <= col.right + 8 && dist < bestDist) {
          best = index;
          bestDist = dist;
        }
      });
      return best;
    };
    const cards = boxes.filter((box) => {
      if (box.rect.top < headerBottom - 4) return false;
      if (box.text.length < 24 || box.rect.width < 64 || box.rect.height < 28) return false;
      const nested = boxes.some(
        (other) =>
          other.node !== box.node &&
          box.node.contains(other.node) &&
          other.text.length >= 24 &&
          other.rect.width > 60 &&
          other.rect.height > 24,
      );
      return !nested;
    });
    if (cards.length < 3) return null;
    const names = boxes
      .filter((box) => {
        if (box.rect.top < headerBottom - 4) return false;
        if (columnOf(box.rect) !== 0) return false;
        if (box.text.length < 4 || box.text.length > 80) return false;
        if (cards.includes(box)) return false;
        return !cards.some((card) => card.node.contains(box.node));
      })
      .sort((a, b) => a.rect.top - b.rect.top);
    const uniqueNames = [];
    names.forEach((box) => {
      const prev = uniqueNames[uniqueNames.length - 1];
      if (prev && Math.abs(prev.rect.top - box.rect.top) < 8 && prev.text === box.text) return;
      uniqueNames.push(box);
    });
    if (uniqueNames.length < 1) return null;
    const groups = uniqueNames.map((name, index) => {
      const next = uniqueNames[index + 1];
      const bottom = next ? next.rect.top - 2 : Infinity;
      return { name, bottom, byCol: cols.map(() => []) };
    });
    cards.forEach((card) => {
      const y = card.rect.top;
      let group = groups[0];
      groups.forEach((item) => {
        if (y >= item.name.rect.top - 6 && y < item.bottom) group = item;
      });
      const col = columnOf(card.rect);
      if (col === 0) return;
      group.byCol[col].push(card);
    });
    groups.forEach((group) => {
      group.byCol.forEach((list) => list.sort((a, b) => a.rect.top - b.rect.top));
    });
    const body = [];
    groups.forEach((group) => {
      const height = Math.max(1, ...group.byCol.map((list) => list.length));
      if (group.byCol.slice(1).every((list) => !list.length)) return;
      for (let row = 0; row < height; row++) {
        const line = cols.map((_, index) => {
          if (index === 0) return row === 0 ? group.name.text : '';
          return group.byCol[index][row]?.text || '';
        });
        if (line.some((cell) => String(cell).trim())) body.push(line);
      }
    });
    if (body.length < 2) return null;
    return pad([cols.map((col) => col.title), ...body]);
  };
  const scan = () => {
    const res = [];
    document.querySelectorAll('table').forEach((t) => {
      if (t.closest('[data-tp]') || !visible(t) || shouldSkipNavCapture(t) || shouldSkipPrintCapture(t))
        return;
      const rows = [...t.rows];
      if (rows.length < 2) return;
      const cols = Math.max(0, ...rows.map((r) => r.cells.length));
      const leafCount = leaves(t).length;
      // Keep real multi-column tables; also keep «1 cell / many spans» for §7.9.
      if (cols < 2 && leafCount < 6) return;
      const visualCols = cols >= 2 ? cols : Math.min(12, Math.max(2, Math.round(leafCount / rows.length)));
      const inMain = t.closest('main, [role="main"], #content, .content, #main') ? 40 : 0;
      res.push({
        el: t,
        rows: rows.length,
        cols: visualCols,
        score: rows.length * visualCols * 1.5 + inMain,
        get: () => fromTable(t),
      });
    });
    const cssGridCols = (el) => {
      let tpl = '';
      let display = '';
      try {
        const style = getComputedStyle(el);
        display = style.display || '';
        tpl = style.gridTemplateColumns || '';
      } catch {
        /* ignore */
      }
      const styleAttr = el.getAttribute('style') || '';
      if (!display.includes('grid') && !/display\s*:\s*grid/i.test(styleAttr)) return 0;
      if (!tpl || tpl === 'none') {
        const inline = /grid-template-columns\s*:\s*([^;]+)/i.exec(styleAttr);
        tpl = (inline && inline[1].trim()) || '';
      }
      if (!tpl || tpl === 'none') return 0;
      const repeat = /repeat\(\s*(\d+)\s*,/i.exec(tpl);
      if (repeat) return Math.max(0, Number(repeat[1]));
      return tpl
        .replace(/minmax\([^)]+\)/gi, 'x')
        .replace(/repeat\([^)]+\)/gi, 'x')
        .trim()
        .split(/\s+/)
        .filter(Boolean).length;
    };
    const fromCssGrid = (el) => {
      const cols = cssGridCols(el);
      if (cols < 2) return null;
      const kids = [...el.children].filter((c) => c.nodeType === 1 && !BAD.split(',').some((s) => c.matches?.(s)));
      if (kids.length < cols * 2) return null;
      const rows = [];
      for (let i = 0; i + cols <= kids.length; i += cols) {
        rows.push(kids.slice(i, i + cols).map(txt));
      }
      return rows.length >= 2 ? pad(rows) : null;
    };
    const isFlexEl = (el) => {
      const styleAttr = el.getAttribute('style') || '';
      if (/display\s*:\s*flex/i.test(styleAttr)) return true;
      try {
        return (getComputedStyle(el).display || '').includes('flex');
      } catch {
        return false;
      }
    };
    /** §7.8/§7.9: gallery → Подпись + Фото. */
    const fromGallery = (el) => {
      if (el.querySelector('table, [role="grid"], [role="table"]')) return null;
      const figures = [...el.querySelectorAll('figure')].filter((fig) => fig.querySelector('img'));
      const items = [];
      if (figures.length >= 4) {
        figures.forEach((fig, i) => {
          const img = fig.querySelector('img');
          if (!img) return;
          const src = img.getAttribute('src') || img.getAttribute('data-src') || '';
          const cap = fig.querySelector('figcaption');
          const caption =
            (cap && txt(cap)) || (img.getAttribute('alt') || '').trim() || `Картинка ${i + 1}`;
          items.push([caption, src]);
        });
      } else {
        const kids = [...el.children].filter((c) => c.nodeType === 1);
        const withImg = kids.filter((c) => c.querySelector('img'));
        if (withImg.length < 4 || withImg.length / Math.max(1, kids.length) < 0.6) return null;
        withImg.forEach((tile, i) => {
          const img = tile.querySelector('img');
          if (!img) return;
          const src = img.getAttribute('src') || '';
          const caption =
            txt(tile.querySelector('figcaption, .caption, .title') || tile).slice(0, 200) ||
            (img.getAttribute('alt') || '').trim() ||
            `Картинка ${i + 1}`;
          items.push([caption, src]);
        });
      }
      if (items.length < 4) return null;
      return pad([['Подпись', 'Фото'], ...items]);
    };
    /** §7.7/§7.8: KPI strip — title + sum + label/value pairs. */
    const isMetricValue = (text) => {
      const t = String(text || '').trim();
      if (!t) return false;
      if (parseRuNumber(t) !== null) return true;
      return /^-?\d+([.,]\d+)?\s*%$/.test(t);
    };
    const isShortLabel = (text) => {
      const t = String(text || '').trim();
      if (!t || isMetricValue(t)) return false;
      if (t.length > 40) return false;
      if (t.length >= 3 && looksLikeTitle(t) && t.length > 28 && /\s/.test(t)) return false;
      return /[A-Za-zА-Яа-я]/.test(t);
    };
    const metricBlockToRow = (texts) => {
      const cells = (texts || []).map((t) => String(t || '').trim()).filter(Boolean);
      if (cells.length < 2) return null;
      const title = cells[0];
      if (!looksLikeTitle(title) || title.length > 48) return null;
      if (!isMetricValue(cells[1])) return null;
      const row = [title, cells[1]];
      let i = 2;
      while (i < cells.length) {
        const a = cells[i];
        const b = cells[i + 1];
        if (isShortLabel(a) && b != null && isMetricValue(b)) {
          row.push(a, b);
          i += 2;
          continue;
        }
        if (isMetricValue(a) || isShortLabel(a)) {
          row.push(a);
          i += 1;
          continue;
        }
        break;
      }
      return row.length >= 4 ? row : null;
    };
    const fromMetricStrip = (el) => {
      const kids = [...el.children].filter(
        (c) => c.nodeType === 1 && !BAD.split(',').some((s) => c.matches?.(s)),
      );
      if (kids.length < 2) return null;
      // Prefer the inner strip: skip wrappers whose child already holds the KPI cards.
      for (const kid of kids) {
        const nested = [...kid.children].filter(
          (c) => c.nodeType === 1 && !BAD.split(',').some((s) => c.matches?.(s)),
        );
        if (nested.length < 2) continue;
        let hits = 0;
        for (const n of nested) {
          if (metricBlockToRow(leaves(n).map(txt).filter(Boolean))) hits++;
        }
        if (hits >= 2 && hits >= nested.length * 0.6) return null;
      }
      const rows = [];
      for (const kid of kids) {
        const row = metricBlockToRow(leaves(kid).map(txt).filter(Boolean));
        if (row) rows.push(row);
      }
      if (rows.length < 2 || rows.length < kids.length * 0.6) return null;
      return pad(rows);
    };
    /** §7.9: flex rows as a table. */
    const fromFlexTable = (el) => {
      const kids = [...el.children].filter((c) => c.nodeType === 1 && !BAD.split(',').some((s) => c.matches?.(s)));
      if (kids.length < 2) return null;
      const flexRows = kids.filter(isFlexEl);
      if (flexRows.length < 2 || flexRows.length / kids.length < 0.7) return null;
      const rows = [];
      for (const row of flexRows) {
        const cells = [...row.children].filter((c) => c.nodeType === 1);
        if (cells.length < 2) continue;
        rows.push(cells.map(txt));
      }
      if (rows.length < 2) return null;
      const widths = rows.map((r) => r.length);
      const mid = [...widths].sort((a, b) => a - b)[Math.floor(widths.length / 2)] || 0;
      if (mid < 2 || mid > 40) return null;
      const cons = widths.filter((w) => Math.abs(w - mid) <= 1).length / widths.length;
      if (cons < 0.6) return null;
      return pad(rows);
    };
    const fromAriaGrid = (root) => {
      const grid =
        /^(grid|table|treegrid)$/i.test(root.getAttribute('role') || '')
          ? root
          : root.querySelector('[role="grid"], [role="table"], [role="treegrid"]');
      if (!grid) return null;
      const rowEls = [...grid.querySelectorAll('[role="row"]')].filter(
        (row) => row.closest('[role="grid"], [role="table"], [role="treegrid"]') === grid,
      );
      if (rowEls.length < 2) return null;
      const rows = rowEls
        .map((row) =>
          [...row.querySelectorAll('[role="gridcell"], [role="columnheader"], [role="rowheader"], [role="cell"]')]
            .filter((cell) => cell.parentElement && cell.parentElement.closest('[role="row"]') === row)
            .map(txt),
        )
        .filter((r) => r.length);
      return rows.length >= 2 && colsN(rows) >= 2 ? pad(rows) : null;
    };

    document.querySelectorAll('[role="grid"], [role="table"]').forEach((g) => {
      if (
        g.closest('[data-tp]') ||
        g.closest('table') ||
        !visible(g) ||
        shouldSkipNavCapture(g) ||
        shouldSkipPrintCapture(g)
      )
        return;
      const rows = fromAriaGrid(g);
      if (!rows) return;
      res.push({
        el: g,
        rows: rows.length,
        cols: colsN(rows),
        score: rows.length * colsN(rows) * 1.4,
        get: () => ({ rows, hint: 'Собрали по ролям таблицы на странице' }),
      });
    });

    document.querySelectorAll('div, section, main, ul').forEach((el) => {
      if (
        el.closest('[data-tp]') ||
        el.closest('table') ||
        el.closest(BAD) ||
        !visible(el) ||
        shouldSkipNavCapture(el) ||
        shouldSkipPrintCapture(el)
      )
        return;
      const laneRows = fromLaneBoard(el);
      if (laneRows && !gridIsThin(laneRows)) {
        res.push({
          el,
          rows: laneRows.length,
          cols: colsN(laneRows),
          score: laneRows.length * colsN(laneRows) * 2,
          get: () => ({
            rows: laneRows,
            hint: 'Доска по столбцам: название слева, карточка — одна ячейка',
          }),
        });
        return;
      }
      const gridRows = fromCssGrid(el);
      if (gridRows) {
        res.push({
          el,
          rows: gridRows.length,
          cols: colsN(gridRows),
          score: gridRows.length * colsN(gridRows) * 1.3,
          get: () => ({ rows: gridRows, hint: 'Похоже на таблицу из блоков (CSS Grid)' }),
        });
        return;
      }
      const metricRows = fromMetricStrip(el);
      if (metricRows) {
        res.push({
          el,
          rows: metricRows.length,
          cols: colsN(metricRows),
          score: metricRows.length * colsN(metricRows) * 1.35,
          get: () => ({
            rows: metricRows,
            hint: 'Похоже на карточки показателей — одна карточка = одна строка Excel',
          }),
        });
        return;
      }
      const flexRows = fromFlexTable(el);
      if (flexRows) {
        res.push({
          el,
          rows: flexRows.length,
          cols: colsN(flexRows),
          score: flexRows.length * colsN(flexRows) * 1.25,
          get: () => ({ rows: flexRows, hint: 'Похоже на таблицу из блоков (Flex)' }),
        });
        return;
      }
      const gal = fromGallery(el);
      if (!gal) return;
      const inMain = el.closest('main, [role="main"], #content, .content, #main') ? 40 : 0;
      res.push({
        el,
        rows: gal.length,
        cols: colsN(gal),
        score: gal.length * colsN(gal) * 1.2 + inMain,
        get: () => ({
          rows: gal,
          hint: 'Похоже на галерею — строки по картинкам или подписям',
        }),
      });
    });

    document.querySelectorAll('body *').forEach((p) => {
      if (
        p.closest('table') ||
        p.closest(BAD) ||
        p.closest('[data-tp]') ||
        shouldSkipNavCapture(p) ||
        shouldSkipPrintCapture(p) ||
        p.children.length < MINROWS
      )
        return;
      if (cssGridCols(p) >= 2) return;
      if ([...p.children].filter((c) => c.nodeType === 1 && isFlexEl(c)).length >= 2) return;
      if (p.querySelectorAll('figure img').length >= 4) return;
      if (/^(grid|table|treegrid)$/i.test(p.getAttribute('role') || '')) return;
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
        const repeatedRows = pad(list.map((r) => leaves(r).map(txt)).filter((r) => r.length));
        if (gridIsThin(repeatedRows)) return;
        res.push({
          el: p,
          rows: list.length,
          cols: m,
          score: Math.round(list.length * m * cons),
          get: () => ({
            rows: repeatedRows,
            hint: 'Похоже на повторяющиеся блоки — один товар или строка = одна запись',
          }),
        });
      });
    });
    res.sort((a, b) => b.score - a.score);
    const out = [];
    res.forEach((c) => {
      if (c.el.tagName !== 'TABLE') {
        const preview = c.get && c.get();
        const rows = preview && preview.rows ? preview.rows : preview;
        if (gridIsThin(rows)) return;
      }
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
  const setBtnOn = (b, on) => {
    b.className = btnClass(on ? 'on' : '');
  };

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
      if (ok) {
        studioApi?.markExported?.();
        return;
      }
    }
    const html = (window.__CH_Studio?.toExcelHtml || ((r) =>
      '<html><head><meta charset="utf-8"></head><body><table border="1">' +
      r.map((row) => '<tr>' + row.map((c) => `<td>${esc(c)}</td>`).join('') + '</tr>').join('') +
      '</table></body></html>'))(rows);
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel' }));
    a.href = url;
    const stampName =
      window.__CH_Studio?.excelFileName?.(document.title, {
        fallback: name || 'таблица',
        ext: 'xls',
      }) ||
      (name || 'таблица') +
        '_' +
        new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') +
        '.xls';
    a.download = stampName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    studioApi?.markExported?.();
  };
  const downloadCsv = () => {
    const rows = currentRows();
    if (!rows.length) {
      status.textContent = (status.textContent || '') + ' · таблица пустая';
      return;
    }
    if (window.__CH_Studio?.downloadCsvFile) {
      const ok = window.__CH_Studio.downloadCsvFile(rows, 'таблица');
      if (ok) {
        studioApi?.markExported?.();
        status.textContent = status.textContent.replace(/ · CSV.*$/, '') + ' · CSV';
      }
      return;
    }
    const text = (window.__CH_Studio?.toCsv || ((r) =>
      r.map((row) => row.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\n')))(rows);
    const a = document.createElement('a');
    const url = URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' }));
    a.href = url;
    a.download =
      window.__CH_Studio?.excelFileName?.(document.title, { fallback: 'таблица', ext: 'csv' }) ||
      'таблица.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    studioApi?.markExported?.();
    status.textContent = status.textContent.replace(/ · CSV.*$/, '') + ' · CSV';
  };
  const downloadMarkdown = () => {
    const rows = currentRows();
    if (!rows.length) {
      status.textContent = (status.textContent || '') + ' · таблица пустая';
      return;
    }
    if (window.__CH_Studio?.downloadMarkdownFile) {
      const ok = window.__CH_Studio.downloadMarkdownFile(rows, 'таблица');
      if (ok) {
        studioApi?.markExported?.();
        status.textContent = status.textContent.replace(/ · Markdown.*$/, '') + ' · Markdown';
      }
    }
  };
  const downloadPlainText = () => {
    const rows = currentRows();
    if (!rows.length) {
      status.textContent = (status.textContent || '') + ' · таблица пустая';
      return;
    }
    if (window.__CH_Studio?.downloadPlainTextFile) {
      const ok = window.__CH_Studio.downloadPlainTextFile(rows, 'таблица');
      if (ok) {
        studioApi?.markExported?.();
        status.textContent = status.textContent.replace(/ · текст.*$/, '') + ' · текст';
      }
    }
  };
  const downloadHtml = () => {
    const rows = currentRows();
    if (!rows.length) {
      status.textContent = (status.textContent || '') + ' · таблица пустая';
      return;
    }
    if (window.__CH_Studio?.downloadHtmlFile) {
      const ok = window.__CH_Studio.downloadHtmlFile(rows, 'таблица');
      if (ok) {
        studioApi?.markExported?.();
        status.textContent = status.textContent.replace(/ · HTML.*$/, '') + ' · HTML';
      }
    }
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

  const panel = el('div', '');
  panel.className = 'ch-panel ch-ui';
  panel.setAttribute('data-tp', '1');
  const titleEl = el('div', '', 'Готовые таблицы');
  titleEl.className = 'ch-panel-title';
  const info = el('div', '', 'Ищем таблицы…');
  info.className = 'ch-panel-status';
  const listBox = el('div', 'display:flex;flex-direction:column;gap:4px;max-height:200px;overflow:auto', '');
  const actions = el('div', '');
  actions.className = 'ch-panel-actions';
  const footer = el('div', '');
  footer.className = 'ch-panel-footer';
  actions.append(
    btn('⬇ Все в Excel', 'success', () => {
      if (!items.length) return;
      const sheets = items
        .map((it, i) => {
          const got = it.get();
          const raw = got && got.rows ? got.rows : got;
          const rows = codeColumn
            ? ensureCatalogHeaders(normalizeRows(raw).rows).rows
            : raw;
          if (it.el.tagName !== 'TABLE' && gridIsThin(rows)) return null;
          return { name: 'Таблица ' + (i + 1), rows };
        })
        .filter(Boolean);
      const fallback = () => {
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
        a.download =
          window.__CH_Studio?.excelFileName?.(document.title, {
            fallback: 'таблицы',
            ext: 'xls',
          }) ||
          'таблицы_' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.xls';
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        info.textContent = 'Настоящий Excel не загрузился — скачан запасной .xls';
        studioApi?.markExported?.();
      };
      void (async () => {
        try {
          await ensureStudio();
        } catch (_) {}
        if (window.__CH_Studio?.downloadXlsxBook) {
          const ok = await window.__CH_Studio.downloadXlsxBook(sheets, toolsBase);
          if (ok) {
            info.textContent = 'Скачан Excel .xlsx';
            studioApi?.markExported?.();
            return;
          }
        }
        fallback();
      })();
    }),
    (() => {
      const frames = btn('Рамки', '', () => {
        hidden = !hidden;
        apply();
      });
      frames.title = 'Скрыть или показать обводку найденных таблиц.';
      return frames;
    })(),
    (() => {
      const again = btn('Обновить', '', () => render());
      again.title = 'Найти таблицы на странице ещё раз.';
      return again;
    })(),
    listBox,
  );
  footer.append(
    (() => {
      const back = btn('В меню', '', () => {
        if (studioApi?.needsExportWarn?.() && !closeArmed) {
          closeArmed = true;
          const msg =
            'Таблицу меняли, Excel ещё не скачан. Нажми «В меню» ещё раз — или сначала скачай файл.';
          if (status?.isConnected) status.textContent = msg;
          else if (info?.isConnected) info.textContent = msg;
          setTimeout(() => {
            closeArmed = false;
          }, 5000);
          return;
        }
        window.__tp.destroy();
        window.__ch_back_to_menu?.();
      });
      back.title = 'Вернуться к списку инструментов без повторного нажатия закладки.';
      return back;
    })(),
    (() => {
      const close = btn('Закрыть', 'danger', () => requestClose());
      close.title = 'Убрать инструмент.';
      return close;
    })(),
  );
  panel.append(titleEl, info, actions, footer);
  root.appendChild(panel);

  const modal = el('div', '');
  modal.className = 'ch-panel ch-panel-studio ch-ui';
  modal.style.display = 'none';
  const studioTitleEl = el('div', '', 'Таблица');
  studioTitleEl.className = 'ch-panel-title';
  const status = el('div', '');
  status.className = 'ch-panel-status';
  const view = el('div', '');
  view.className = 'ch-panel-body';
  const paintModes = () => {
    const raw = !codeColumn;
    setBtnOn(asIsBtn, raw);
    setBtnOn(codeBtn, codeColumn);
  };
  const askStrip = el(
    'div',
    'display:none;gap:8px;align-items:center;flex-wrap:wrap;padding:6px 0;border-top:1px solid var(--ch-line,#2a3038);margin-top:4px',
    '',
  );
  askStrip.setAttribute('data-ch-ask', '1');
  const retune = (fn) => {
    const run = () => {
      askStrip.style.display = 'none';
      askStrip.replaceChildren();
      userPickedModes = true;
      dirty = false;
      fn();
      if (studioRaw.length) void openStudio(studioRaw, studioTitle, true);
    };
    if (!dirty) {
      run();
      return;
    }
    askStrip.replaceChildren(
      el('span', 'color:var(--ch-warn,#e6c07b);font-weight:500', 'Собрать заново? Правки пропадут.'),
      btn('Собрать заново', 'primary', run),
      btn('Оставить правки', '', () => {
        askStrip.style.display = 'none';
        askStrip.replaceChildren();
      }),
    );
    askStrip.style.display = 'flex';
  };
  const asIsBtn = btn('Как на странице', '', () =>
    retune(() => {
      labelValues = false;
      codeColumn = false;
    }),
  );
  const codeBtn = btn('Умная вёрстка', '', () =>
    retune(() => {
      codeColumn = !codeColumn;
    }),
  );
  codeBtn.title =
    'Выравнивает кривую сетку и ставит код в новый столбец, если он нашёлся.';
  paintModes();

  let studioRaw = [];
  let studioTitle = 'Таблица';
  let studioHint = '';

  const openStudio = async (capture, title, keepRaw) => {
    const got = capture && capture.rows ? capture : { rows: capture || [], hint: '' };
    if (!keepRaw) {
      studioRaw = (got.rows || []).map((r) => [...r]);
      studioHint = got.hint || '';
      dirty = false;
    }
    studioTitle = title || studioTitle || 'Таблица';
    studioRows = pad(studioRaw);
    if (!userPickedModes) {
      codeColumn =
        JSON.stringify(normalizeRows(studioRaw).rows) !== JSON.stringify(studioRaw) ||
        shapeRecordGrid(studioRaw).shaped;
    }
    const beforeCount = studioRaw.length;
    if (codeColumn) {
      studioRows = ensureCatalogHeaders(normalizeRows(studioRaw).rows).rows;
      const shaped = shapeRecordGrid(studioRows);
      if (shaped.shaped) {
        studioRows = shaped.rows;
        if (shaped.note) studioHint = studioHint ? studioHint + '. ' + shaped.note : shaped.note;
      }
    }
    paintModes();
    const width = colsN(studioRows);
    const scrubbed = Math.max(0, beforeCount - studioRows.length);
    status.textContent =
      `В таблице: ${studioRows.length} строк, ${width} столбцов` +
      (scrubbed ? `. убрано ${scrubbed} лишних строк` : '') +
      (studioHint ? '. ' + studioHint : '') +
      (studioTitle ? ` · ${studioTitle}` : '');
    panel.style.display = 'none';
    modal.style.display = 'flex';
    modal.style.zIndex = '20';
    items.forEach((item) => {
      if (item.badge) item.badge.style.display = 'none';
      if (item.frame) item.frame.style.display = 'none';
    });
    try {
      const Studio = await ensureStudio();
      studioApi?.destroy?.();
      studioApi = Studio.mount(view, {
        rows: studioRows,
        onChange: () => {
          dirty = true;
          status.textContent = `В таблице: ${studioApi?.getRows?.().length || studioRows.length} строк · ячейки меняли вручную`;
        },
      });
    } catch (err) {
      view.replaceChildren(el('div', 'color:#f07178;padding:8px', err.message || String(err)));
    }
  };

  const hideStudio = () => {
    modal.style.display = 'none';
    studioApi?.destroy?.();
    studioApi = null;
    panel.style.display = 'flex';
    if (!hidden) {
      items.forEach((item) => {
        if (item.badge) item.badge.style.display = 'block';
        if (item.frame) item.frame.style.display = 'block';
      });
      place();
    }
  };
  const backBtn = btn('Назад', '', hideStudio);
  backBtn.title = 'Вернуться к списку таблиц. Инструмент останется.';
  const rowLook = el('div', '');
  rowLook.className = 'ch-panel-row';
  const rowSave = el('div', '');
  rowSave.className = 'ch-panel-row';
  rowLook.append(backBtn, asIsBtn, codeBtn);
  const mdBtn = btn('Скачать Markdown', '', downloadMarkdown);
  mdBtn.setAttribute('data-ch-table-md', '1');
  mdBtn.title = 'Таблица в файл .md (разметка для заметок и GitHub).';
  const txtBtn = btn('Скачать текст', '', downloadPlainText);
  txtBtn.setAttribute('data-ch-table-txt', '1');
  txtBtn.title = 'Таблица в обычный текст .txt (столбцы через Tab).';
  const htmlBtn = btn('Скачать HTML', '', downloadHtml);
  htmlBtn.setAttribute('data-ch-table-html', '1');
  htmlBtn.title = 'Чистая HTML-таблица .html — открыть в браузере или вставить на сайт.';
  rowSave.append(
    btn('Скачать Excel', 'success', () => void downloadExcel(currentRows())),
    btn('Скачать CSV', '', downloadCsv),
    mdBtn,
    txtBtn,
    htmlBtn,
    btn('Копировать в Excel', '', copyTSV),
  );
  modal.append(studioTitleEl, status, rowLook, rowSave, askStrip, view);
  const GEOM_KEY = 'ch-panel-geom:dom-studio';
  const LEGACY_SIZE_KEY = 'ch-panel-size:dom-studio:' + location.host;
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
    studioTitleEl.addEventListener('mousedown', (e) => {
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

  const apply = () =>
    items.forEach((i) => {
      i.el.style.setProperty('outline', hidden ? i.prevOutline : `3px solid ${i.color}`, hidden ? '' : 'important');
      i.el.style.setProperty('outline-offset', hidden ? i.prevOffset : '2px', hidden ? '' : 'important');
      i.badge.style.display = hidden ? 'none' : 'block';
      if (i.frame) i.frame.style.display = hidden ? 'none' : 'block';
    });

  const clear = () => {
    items.forEach((i) => {
      i.el.style.removeProperty('outline');
      i.el.style.removeProperty('outline-offset');
      if (i.prevOutline) i.el.style.outline = i.prevOutline;
      if (i.prevOffset) i.el.style.outlineOffset = i.prevOffset;
      i.badge.remove();
      i.frame?.remove();
    });
    items = [];
  };

  const place = () =>
    items.forEach((i) => {
      const r = i.el.getBoundingClientRect();
      const off = r.bottom < 0 || r.top > innerHeight || r.width < 2 || r.height < 2;
      const show = off ? 'hidden' : 'visible';
      i.badge.style.visibility = show;
      i.badge.style.left = Math.max(0, r.left + 6) + 'px';
      i.badge.style.top = Math.max(0, r.top + 6) + 'px';
      if (!i.frame) return;
      i.frame.style.visibility = show;
      i.frame.style.left = Math.max(0, r.left) + 'px';
      i.frame.style.top = Math.max(0, r.top) + 'px';
      i.frame.style.width = Math.max(0, r.width) + 'px';
      i.frame.style.height = Math.max(0, r.height) + 'px';
    });

  const render = () => {
    clear();
    items = scan().map((c, k) => {
      c.color = color(k);
      c.prevOutline = c.el.style.outline;
      c.prevOffset = c.el.style.outlineOffset;
      c.badge = el(
        'button',
        `position:fixed;z-index:8;pointer-events:auto;cursor:pointer;background:${c.color};color:#fff;padding:4px 8px;border:0;border-radius:5px;box-shadow:0 1px 6px rgba(0,0,0,.4);font:600 13px sans-serif`,
        'Открыть',
      );
      c.badge.type = 'button';
      c.badge.setAttribute('data-ch-open-table', String(k));
      c.badge.title = `${c.rows} строк, ${c.cols} столбцов. Открыть в редакторе.`;
      c.frame = el(
        'button',
        'position:fixed;z-index:2;pointer-events:auto;cursor:pointer;background:transparent;border:0;padding:0;margin:0',
        '',
      );
      c.frame.type = 'button';
      c.frame.setAttribute('data-ch-open-table', String(k));
      c.frame.setAttribute('aria-label', 'Открыть таблицу ' + (k + 1));
      c.frame.title = 'Открыть таблицу в редакторе';
      const activate = (event) => {
        event.preventDefault();
        event.stopPropagation();
        openFromHit(c.badge);
      };
      c.badge.addEventListener('click', activate);
      c.frame.addEventListener('click', activate);
      root.appendChild(c.frame);
      root.appendChild(c.badge);
      return c;
    });
    info.textContent = 'Найдено таблиц: ' + items.length;
    if (listBox) {
      listBox.replaceChildren();
      items.forEach((item, index) => {
        const openBtn = btn('Открыть таблицу ' + (index + 1), '', (event) => {
          event.preventDefault();
          event.stopPropagation();
          void openStudio(item.get(), 'Таблица ' + (index + 1));
        });
        openBtn.title = item.rows + ' строк, ' + item.cols + ' столбцов';
        listBox.append(openBtn);
      });
    }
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
      hideStudio();
      return;
    }
    requestClose();
  };
  addEventListener('keydown', onToolEsc, true);
  let openLock = 0;
  const openFromHit = (hit) => {
    if (!hit || !root.contains(hit)) return;
    const now = Date.now();
    if (now - openLock < 400) return;
    openLock = now;
    const index = Number(hit.getAttribute('data-ch-open-table'));
    const item = items[index];
    if (!item || !item.get) return;
    void openStudio(item.get(), 'Таблица ' + (index + 1));
  };
  const hitFromEvent = (event) => {
    const raw = event.target;
    const node = raw && raw.nodeType === 1 ? raw : raw && raw.parentElement;
    if (!node || !node.closest) return null;
    return node.closest('[data-ch-open-table]');
  };
  const onFrameOpen = (event) => {
    const hit = hitFromEvent(event);
    if (!hit) return;
    event.preventDefault();
    event.stopPropagation();
    openFromHit(hit);
  };
  addEventListener('pointerdown', onFrameOpen, true);
  addEventListener('click', onFrameOpen, true);

  const firstTip = (() => {
    const key = 'ch-first-tip:dom-tables';
    try {
      if (localStorage.getItem(key)) return null;
      localStorage.setItem(key, '1');
    } catch {
      if (window.__ch_tip_dom) return null;
      window.__ch_tip_dom = 1;
    }
    return 'Найденные таблицы — в списке. Открой → правь → «Скачать Excel». Esc закрывает редактор, ещё раз — инструмент.';
  })();
  if (firstTip) info.textContent = firstTip;

  window.__tp = {
    destroy() {
      removeEventListener('keydown', onToolEsc, true);
      removeEventListener('pointerdown', onFrameOpen, true);
      removeEventListener('click', onFrameOpen, true);
      unbindStudioVp?.();
      removeEventListener('mousemove', onResizeMove);
      removeEventListener('mouseup', onResizeEnd);
      clear();
      studioApi?.destroy?.();
      root.remove();
      clearInterval(timer);
      removeEventListener('scroll', onMove, true);
      removeEventListener('resize', onMove);
      delete window.__tp;
    },
    _test: {
      normalizeRows,
      looksLikeId,
      looksLikeTitle,
      fromTable,
      fromLaneBoard,
      gridIsThin,
      buildGrid,
      colsN,
      scan,
      shouldSkipNavCapture,
      isInsidePageNavChrome,
      shouldSkipPrintCapture,
      isInsidePrintOnly,
    },
  };
  render();
})();
