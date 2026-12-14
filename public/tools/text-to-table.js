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
  window.__tp?.destroy?.();
  window.__cards?.destroy?.();
  window.__ch_shot?.destroy?.();
  window.__tx?.destroy?.();
  if (window.__CH_MODE__ === 'editor') {
    window.__CH_MODE__ = undefined;
    window.__CH_FROM_BOOKMARK__ = true;
    window.__CH_CAPTURE__ = { mode: 'page', view: 'table' };
  }
  if (!document.getElementById('ch-tokens')) {
    const s = document.createElement('style');
    s.id = 'ch-tokens';
    s.textContent = ":root,.ch-ui{--ch-bg:#171a1f;--ch-surface:#1e232b;--ch-text:#e8eaed;--ch-muted:#9aa0a6;--ch-line:#2a3038;--ch-primary:#3d8bff;--ch-success:#1a7f37;--ch-danger:#a00;--ch-focus:#8ab4f8;--ch-warn:#e6c07b;--ch-radius:10px;--ch-space:8px;--ch-font:system-ui,\"Segoe UI\",sans-serif;--ch-shadow:0 8px 28px rgba(0,0,0,.45)}.ch-panel{position:fixed;right:16px;top:16px;pointer-events:auto;background:var(--ch-bg,#171a1f);color:var(--ch-text,#e8eaed);border:1px solid var(--ch-line,#2a3038);border-radius:var(--ch-radius,10px);padding:12px;box-shadow:var(--ch-shadow,0 8px 28px rgba(0,0,0,.45));display:flex;flex-direction:column;gap:8px;min-width:min(280px,calc(100vw - 32px));max-width:min(340px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:hidden;font:14px/1.4 var(--ch-font,system-ui,sans-serif);z-index:2147483647;box-sizing:border-box}.ch-panel-title{font-weight:600;font-size:14px;line-height:1.3;cursor:move;flex-shrink:0}.ch-panel-status{font-size:13px;color:var(--ch-muted,#9aa0a6);min-height:1.2em;overflow-wrap:anywhere;flex-shrink:0}.ch-panel-actions{display:flex;flex-direction:column;gap:6px;flex-shrink:0;overflow:auto;min-height:0}.ch-panel-footer{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px;flex-shrink:0}.ch-panel-progress{height:8px;border-radius:999px;background:var(--ch-line,#2a3038);overflow:hidden;visibility:hidden;flex-shrink:0}.ch-panel-tip{font-size:11px;color:var(--ch-muted,#9aa0a6);line-height:1.35}.ch-panel-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.ch-panel-wide{min-width:360px;max-width:min(560px,92vw);width:min(560px,92vw);max-height:80vh}.ch-panel-studio{width:min(92vw,960px);height:min(86vh,720px);max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);min-width:min(420px,92vw)}.ch-panel-body{flex:1;overflow:hidden;display:flex;flex-direction:column;min-height:0}.ch-btn{pointer-events:auto;cursor:pointer;border:0;border-radius:8px;padding:8px 12px;color:var(--ch-text,#e8eaed);background:var(--ch-surface,#1e232b);font:600 13px var(--ch-font,system-ui,sans-serif);margin:0;min-height:32px;min-width:32px;box-sizing:border-box;text-align:left}.ch-btn:hover{filter:brightness(1.08)}.ch-btn:active{filter:brightness(0.95)}.ch-btn:disabled,.ch-btn[aria-disabled=\"true\"]{opacity:.45;cursor:not-allowed;filter:none}@keyframes ch-busy-pulse{0%,100%{opacity:1}50%{opacity:.45}}.ch-btn[aria-busy=\"true\"]{cursor:wait;animation:ch-busy-pulse 1s ease-in-out infinite}.ch-btn-primary{background:var(--ch-primary,#3d8bff);color:#fff}.ch-btn-success{background:var(--ch-success,#1a7f37);color:#fff}.ch-btn-danger{background:var(--ch-danger,#a00);color:#fff}.ch-btn-block{display:block;width:100%}.ch-status-ok{color:#3dd68c}.ch-status-err{color:#f07178}.ch-panel,.ch-ui{color-scheme:dark}.ch-panel .ch-btn,.ch-ui .ch-btn{color:#e8eaed !important;background-color:#1e232b !important;-webkit-text-fill-color:#e8eaed;border:1px solid #5c6778}.ch-panel .ch-btn-primary,.ch-ui .ch-btn-primary{color:#fff !important;background-color:#1558c0 !important;-webkit-text-fill-color:#fff;border-color:#1558c0}.ch-panel .ch-btn-success,.ch-ui .ch-btn-success{color:#fff !important;background-color:#146c2e !important;-webkit-text-fill-color:#fff;border-color:#146c2e}.ch-panel .ch-btn-danger,.ch-ui .ch-btn-danger{color:#fff !important;background-color:#9b1c1c !important;-webkit-text-fill-color:#fff;border-color:#9b1c1c}";
    (document.head || document.documentElement).appendChild(s);
  }
  const BAD = 'script,style,noscript,svg,template,head,[data-tx]';
  let merge = 6, gap = 14, frags = [], grid = [], rawGrid = [], labelValues = false, codeColumn = false, dirty = false, userPickedModes = false;
  /** «Вся страница» and «Область» read the screen like 5 November. */
  let classicSpatial = true;
  /** When set, rebuild prefers DOM analyzer rows over spatial text (§7.9). */
  let domCapture = null;
  let summaryGrid = null;
  let showingSummary = false;
  let summaryBtn = null;
  /** 0…1 from last capture; mid band → ask умная вёрстка / как на странице (§8.7). */
  let captureConfidence = null;
  const LAYOUT_ASK_FLOOR = 0.4;
  const LAYOUT_AUTO_FLOOR = 0.75;
  const LAYOUT_ASK_QUESTION =
    'Не уверены в сетке — умная вёрстка или оставить как на странице?';
  const needsLayoutAsk = (confidence) =>
    Number.isFinite(confidence) && confidence >= LAYOUT_ASK_FLOOR && confidence < LAYOUT_AUTO_FLOOR;
  const shouldAskLayoutForm = (confidence, shelf, pageForm) =>
    !shelf &&
    pageForm !== 'metric-strip' &&
    pageForm !== 'card-shelf' &&
    needsLayoutAsk(confidence);
  /** Active tab/filter/sort label at the moment of capture (§8.7). */
  let capturedScope = null;
  let studioApi = null;
  let lastRegion = null;
  let closeArmed = false;
  let scrollStop = false;
  const requestClose = () => {
    if (studioApi?.needsExportWarn?.() && !closeArmed) {
      closeArmed = true;
      const msg =
        'Таблицу меняли, Excel ещё не скачан. Нажми «Закрыть» ещё раз — или сначала скачай файл.';
      if (status?.isConnected) status.textContent = msg;
      else if (starterStatus?.isConnected) starterStatus.textContent = msg;
      setTimeout(() => {
        closeArmed = false;
      }, 5000);
      return;
    }
    scrollStop = true;
    window.__tx?.destroy?.();
  };

  const toolsBase =
    window.__CH_BASE__ ||
    (document.currentScript && document.currentScript.src
      ? document.currentScript.src.replace(/[^/]*$/, '')
      : new URL('tools/', location.href).href);

  const root = document.createElement('div');
  root.setAttribute('data-tx', '1');
  root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483647;font:13px sans-serif';
  document.body.appendChild(root);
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

  const isPercentText = (raw) => /^\s*-?[\d\s]+(?:[.,]\d+)?\s*%\s*$/.test(String(raw || ''));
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
  const looksLikeId = (text) => {
    const t = String(text || '').trim();
    if (!t || t.length > 64) return false;
    if (/\s{2,}/.test(t) && t.length > 40) return false;
    if (parseRuNumber(t) !== null) return false;
    if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(t)) return true;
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
          (looksLikeId(first) && first) || (cells.slice(1).find((c) => looksLikeId(c)) || '');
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
    const w = Math.max(0, ...rows.map((r) => r.length));
    rows = rows
      .filter((r) => r.some((c) => String(c).trim()))
      .map((r) => {
        const c = [...r];
        while (c.length < w) c.push('');
        return c;
      });
    return { rows, meta: { merged } };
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

  const colsNGrid = (g) => (g.length ? Math.max(...g.map((r) => r.length)) : 0);
  const columnCells = (rows, col) =>
    rows.map((r) => String((r && r[col]) || '').trim()).filter(Boolean);
  const columnLooksLikeCardStack = (cells) => {
    if (cells.length < 2) return false;
    const titles = cells.filter((t) => looksLikeTitle(t)).length;
    const nums = cells.filter(
      (t) =>
        parseRuNumber(t) !== null ||
        /^\d+[\s\u00a0]*отзыв/i.test(t) ||
        /%$/.test(t) ||
        /^[1-5]([.,]\d+)?\s*★?$/.test(t),
    ).length;
    return titles >= 1 && nums >= 1 && titles + nums >= Math.ceil(cells.length * 0.55);
  };
  const looksLikeCardShelf = (rows) => {
    if (!rows || !rows.length) return false;
    const cols = colsNGrid(rows);
    if (cols < 3 || rows.length < 2) return false;
    let cardish = 0;
    for (let c = 0; c < cols; c++) {
      if (columnLooksLikeCardStack(columnCells(rows, c))) cardish++;
    }
    return cardish >= 3 || (cols >= 4 && cardish >= Math.ceil(cols * 0.6));
  };
  const reshapeCardShelf = (rows) => {
    const cols = colsNGrid(rows);
    const out = [];
    for (let c = 0; c < cols; c++) {
      const cells = columnCells(rows, c);
      if (cells.length) out.push(cells);
    }
    return out;
  };
  const isMetricValueTxt = (text) => {
    const t = String(text || '').trim();
    if (!t) return false;
    if (parseRuNumber(t) !== null) return true;
    return /^-?\d+([.,]\d+)?\s*%$/.test(t);
  };
  const isShortLabelTxt = (text) => {
    const t = String(text || '').trim();
    if (!t || isMetricValueTxt(t)) return false;
    if (t.length > 40) return false;
    if (t.length >= 3 && looksLikeTitle(t) && t.length > 28 && /\s/.test(t)) return false;
    return /[A-Za-zА-Яа-я]/.test(t);
  };
  const metricBlockToRow = (texts) => {
    const cells = (texts || []).map((t) => String(t || '').trim()).filter(Boolean);
    if (cells.length < 2) return null;
    const title = cells[0];
    if (!looksLikeTitle(title) || title.length > 48) return null;
    if (!isMetricValueTxt(cells[1])) return null;
    const row = [title, cells[1]];
    let i = 2;
    while (i < cells.length) {
      const a = cells[i];
      const b = cells[i + 1];
      if (isShortLabelTxt(a) && b != null && isMetricValueTxt(b)) {
        row.push(a, b);
        i += 2;
        continue;
      }
      if (isMetricValueTxt(a) || isShortLabelTxt(a)) {
        row.push(a);
        i += 1;
        continue;
      }
      break;
    }
    return row.length >= 4 ? row : null;
  };
  const looksLikeMetricStripGrid = (rows) => {
    if (!rows || !rows.length) return false;
    const cols = colsNGrid(rows);
    if (cols < 2 || rows.length < 2) return false;
    let good = 0;
    for (let c = 0; c < cols; c++) {
      if (metricBlockToRow(columnCells(rows, c))) good++;
    }
    return good >= 2 && good >= Math.ceil(cols * 0.5);
  };
  const reshapeMetricStrip = (rows) => {
    const cols = colsNGrid(rows);
    const out = [];
    for (let c = 0; c < cols; c++) {
      const row = metricBlockToRow(columnCells(rows, c));
      if (row) out.push(row);
    }
    return out.length ? padDom(out) : rows;
  };

  const isNumTok = (t) => {
    const s = String(t || '').trim();
    if (!s) return false;
    if (parseRuNumber(s) !== null) return true;
    return /%$/.test(s);
  };
  const pairLabelValues = (frags, mergePx) => {
    const empty = { rows: [], use: false, paired: 0 };
    if (!frags || frags.length < 4) return empty;
    const hs = frags.map((f) => f.h).sort((a, b) => a - b);
    const tol = Math.max(4, hs[Math.floor(hs.length / 2)] * 0.65);
    const sorted = [...frags].sort((a, b) => a.y - b.y || a.x1 - b.x1);
    const lines = [];
    sorted.forEach((f) => {
      const last = lines[lines.length - 1];
      if (last && Math.abs(f.y - last.y) <= tol) {
        last.items.push(f);
        last.y = (last.y * (last.items.length - 1) + f.y) / last.items.length;
      } else lines.push({ y: f.y, items: [f] });
    });
    const phrases = [];
    lines.forEach((line) => {
      const items = [...line.items].sort((a, b) => a.x1 - b.x1);
      const row = [];
      items.forEach((it) => {
        const prev = row[row.length - 1];
        const gap = prev ? it.x1 - prev.x2 : 999;
        const join =
          prev &&
          gap <= (mergePx || 10) &&
          gap >= -2 &&
          ((isNumTok(prev.t) && isNumTok(it.t)) || (!isNumTok(prev.t) && !isNumTok(it.t)));
        if (prev && join) {
          prev.t += (gap > 1 ? ' ' : '') + it.t;
          prev.x2 = Math.max(prev.x2, it.x2);
        } else row.push({ t: it.t, x1: it.x1, x2: it.x2, y: it.y, h: it.h });
      });
      row.forEach((p) => {
        p.num = isNumTok(p.t);
        phrases.push(p);
      });
    });
    let mixed = 0;
    lines.forEach((line) => {
      const ps = phrases.filter((p) => Math.abs(p.y - line.y) <= tol);
      const hasText = ps.some((p) => !p.num && /[A-Za-zА-Яа-я]/.test(p.t));
      const hasNum = ps.some((p) => p.num);
      if (hasText && hasNum && ps.length >= 3) mixed++;
    });
    if (mixed >= 2 && mixed >= lines.length * 0.35) return empty;
    const numbers = phrases.filter((p) => p.num).sort((a, b) => a.y - b.y || a.x1 - b.x1);
    if (numbers.length < 3) return empty;
    const labels = phrases.filter((p) => !p.num && /[A-Za-zА-Яа-я]/.test(p.t));
    const ov = (a, b) => {
      const inter = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1);
      if (inter <= 0) return 0;
      const minW = Math.min(a.x2 - a.x1, b.x2 - b.x1);
      return minW <= 1 ? 0 : inter / minW;
    };
    const rows = [];
    let paired = 0;
    numbers.forEach((num) => {
      let best = null;
      let bestScore = -1e9;
      labels.forEach((lab) => {
        if (lab.y >= num.y - 1) return;
        const dy = num.y - lab.y;
        if (dy > 72) return;
        const ratio = ov(lab, num);
        if (ratio < 0.4) return;
        const score = ratio * 120 - dy;
        if (score > bestScore) {
          bestScore = score;
          best = lab;
        }
      });
      if (!best) return;
      paired++;
      rows.push([best.t, num.t]);
    });
    const use = paired >= 3 && paired / numbers.length >= 0.55;
    return { rows: use ? rows : [], use, paired };
  };

  const viewportCaptureBox = (view) => {
    const w = view || window;
    const x1 = Number(w.scrollX) || 0;
    const y1 = Number(w.scrollY) || 0;
    const width = Math.max(1, Number(w.innerWidth) || 1);
    const height = Math.max(1, Number(w.innerHeight) || 1);
    return { x1, y1, x2: x1 + width, y2: y1 + height };
  };
  const scrollCollectToggleLabel = (on) => (on ? 'Запомнили прокрутку' : 'Запомнили видимое');
  const CAPTURE_PREFS_KEY = 'ch-capture-prefs';
  const loadCapturePrefsLocal = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(CAPTURE_PREFS_KEY) || 'null');
      return {
        scrubJunk: !raw || raw.scrubJunk !== false,
        pricesAsNumbers: !raw || raw.pricesAsNumbers !== false,
        includeImages: !!(raw && raw.includeImages),
        scrollCollect: !!(raw && raw.scrollCollect),
      };
    } catch {
      return { scrubJunk: true, pricesAsNumbers: true, includeImages: false, scrollCollect: false };
    }
  };
  const loadCapturePrefs = loadCapturePrefsLocal;
  /** §2: with extension, also keep prefs in chrome.storage (all sites). */
  const extStorageCall = (op, value) =>
    new Promise((resolve) => {
      if (!window.__CH_EXT__) {
        resolve(null);
        return;
      }
      const id = 'ch-pref-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
      const onMsg = (event) => {
        if (event.source !== window) return;
        const data = event.data;
        if (!data || data.type !== 'ch-ext-storage-result' || data.id !== id) return;
        removeEventListener('message', onMsg);
        resolve(data);
      };
      addEventListener('message', onMsg);
      window.postMessage(
        { type: 'ch-ext-storage', id, op, key: CAPTURE_PREFS_KEY, value },
        '*',
      );
      setTimeout(() => {
        removeEventListener('message', onMsg);
        resolve(null);
      }, 1500);
    });
  const saveCapturePrefs = (prefs) => {
    try {
      localStorage.setItem(CAPTURE_PREFS_KEY, JSON.stringify(prefs));
    } catch {
      /* ignore */
    }
    if (window.__CH_EXT__) void extStorageCall('set', prefs);
  };
  const hydrateCapturePrefsFromExt = async () => {
    if (!window.__CH_EXT__) return loadCapturePrefsLocal();
    const res = await extStorageCall('get');
    if (res && res.ok && res.value && typeof res.value === 'object') {
      const next = {
        scrubJunk: res.value.scrubJunk !== false,
        pricesAsNumbers: !!res.value.pricesAsNumbers,
        includeImages: !!res.value.includeImages,
        scrollCollect: !!res.value.scrollCollect,
      };
      try {
        localStorage.setItem(CAPTURE_PREFS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    }
    return loadCapturePrefsLocal();
  };
  const JUNK_PICTURE =
    /(pixel|spacer|tracking|1x1|blank\.gif|counter|beacon|favicon|sprite|badge|icon[_-]?\d)/i;
  const resolveImageSrc = (img) => {
    const lazy =
      img.getAttribute('data-src') ||
      img.getAttribute('data-lazy-src') ||
      img.getAttribute('data-original') ||
      img.getAttribute('data-url') ||
      '';
    const current = img.currentSrc || img.getAttribute('src') || '';
    let src = current;
    if (lazy && (!current || (current.startsWith('data:') && current.length < 200))) {
      try {
        src = new URL(lazy, img.baseURI || location.href).href;
      } catch {
        src = lazy;
      }
    }
    if (!src) return null;
    if (src.startsWith('data:') && !/^data:image\//i.test(src)) return null;
    if (src.startsWith('data:') && src.length < 80) return null;
    return src;
  };
  const isMeaningfulTableImage = (src, width, height) => {
    const url = String(src || '').trim();
    if (!url) return false;
    if (JUNK_PICTURE.test(url)) return false;
    if (/\.ico(\?|#|$)/i.test(url)) return false;
    if (/\.svg(\?|#|$)/i.test(url) && (!width || width < 96) && (!height || height < 96)) return false;
    if (width && height && width > 0 && height > 0 && width <= 48 && height <= 48) return false;
    return true;
  };
  const preferLargerTableImageUrl = (url) => {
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
  const pickBestImageIn = (root) => {
    const imgs = [...root.querySelectorAll('img')];
    let best = null;
    for (const img of imgs) {
      const raw = resolveImageSrc(img);
      if (!raw) continue;
      const width = img.naturalWidth || Number(img.getAttribute('width')) || 0;
      const height = img.naturalHeight || Number(img.getAttribute('height')) || 0;
      if (!isMeaningfulTableImage(raw, width, height)) continue;
      const src = preferLargerTableImageUrl(raw);
      const area = Math.max(1, width || 120) * Math.max(1, height || 120);
      if (!best || area > best.area) best = { src, area };
    }
    return best ? best.src : null;
  };
  const attachPhotoColumn = (rows, photos, sourceLen) => {
    if (!rows.length) return rows;
    let urls = photos.map((p) => (p ? String(p) : null));
    if (rows.length === sourceLen + 1 && photos.length === sourceLen) urls = [null, ...urls];
    while (urls.length < rows.length) urls.push(null);
    urls = urls.slice(0, rows.length);
    if (!urls.some((u) => u)) return rows;
    return rows.map((row, i) => {
      const label = i === 0 && !urls[i] ? 'Фото' : urls[i] || '';
      return [label, ...row];
    });
  };
  const rowFingerprint = (row) =>
    row
      .map((c) => String(c ?? '').trim().replace(/\s+/g, ' ').toLowerCase())
      .filter(Boolean)
      .join('\t');
  /** Exact duplicate data rows — status note only; studio paints them (§8.7). */
  const findDuplicateRows = (rows, hasHeader = true) => {
    const start = hasHeader && rows.length ? 1 : 0;
    const seen = new Set();
    const duplicateIndexes = [];
    for (let i = start; i < rows.length; i++) {
      const fp = rowFingerprint(rows[i]);
      if (!fp) continue;
      if (seen.has(fp)) duplicateIndexes.push(i);
      else seen.add(fp);
    }
    return { duplicateIndexes, count: duplicateIndexes.length };
  };
  const isHoverChrome = (el) => {
    if (!el) return false;
    if (el.getAttribute('aria-hidden') === 'true') return true;
    const cls = typeof el.className === 'string' ? el.className : el.getAttribute('class') || '';
    if (!/(^|[\s_-])(hover|hovered|is-hover|is-hovered|row-hover|has-hover|mouseover|shadow)([\s_-]|$)/i.test(cls))
      return false;
    const text = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!text) return true;
    return !text.replace(/[·•|›‹«»…]/g, '').trim();
  };
  const insideHoverChrome = (el) => {
    let cur = el;
    let guard = 0;
    while (cur && guard++ < 12) {
      if (isHoverChrome(cur)) return true;
      cur = cur.parentElement;
    }
    return false;
  };
  const skipHoverRow = (rowEl) => isHoverChrome(rowEl);
  const NAV_TAGS = { nav: 1, aside: 1 };
  const NAV_ROLES = /^(navigation|complementary|menubar|menu|tree|tablist|directory)$/i;
  const NAV_NAMES =
    /(^|[\s_-])(sidebar|side-bar|sidenav|side-nav|side-menu|left-menu|left-nav|main-nav|site-nav|nav-menu|menu-list|category-nav|categories|breadcrumb|breadcrumbs)([\s_-]|$)/i;
  const isNavChromeRoot = (el) => {
    if (!el || !el.tagName) return false;
    const tag = el.tagName.toLowerCase();
    if (NAV_TAGS[tag]) return true;
    const role = el.getAttribute('role') || '';
    if (NAV_ROLES.test(role)) return true;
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
  const mergeCaptureRows = (base, incoming) => {
    const out = base.map((r) => [...r]);
    const seen = new Set(out.map(rowFingerprint).filter(Boolean));
    const headerFp = out[0] ? rowFingerprint(out[0]) : '';
    let added = 0;
    for (const row of incoming) {
      const fp = rowFingerprint(row);
      if (!fp) continue;
      if (headerFp && fp === headerFp) continue;
      if (seen.has(fp)) continue;
      seen.add(fp);
      out.push([...row]);
      added++;
    }
    const width = Math.max(0, ...out.map((r) => r.length));
    return {
      rows: out.map((r) => {
        const next = [...r];
        while (next.length < width) next.push('');
        return next;
      }),
      added,
    };
  };
  const VIRTUAL_LIST_MESSAGE =
    'На экране только часть списка (виртуальная лента). Нажми «Прокрутить и собрать» или «Дособрать с страницы» — иначе в файле будет неполно';
  const parseVirtualCount = (raw) => {
    if (raw == null || raw === '') return null;
    const n = Number(String(raw).replace(/\s/g, ''));
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
  };
  const countVirtualRowsIn = (root) => {
    const rows = root.querySelectorAll('[role="row"], tr');
    if (rows.length) return rows.length;
    return [...root.children].filter((el) => {
      if (!(el instanceof Element)) return false;
      const role = (el.getAttribute('role') || '').toLowerCase();
      if (role === 'presentation' || role === 'none') return false;
      if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'TEMPLATE') return false;
      return true;
    }).length;
  };
  const detectAriaVirtualList = (root) => {
    const hosts = (root || document).querySelectorAll(
      '[aria-rowcount], [role="grid"], [role="treegrid"], [role="table"], [role="listbox"]',
    );
    for (const el of hosts) {
      let declared = parseVirtualCount(el.getAttribute('aria-rowcount'));
      if (declared == null) {
        const sizes = [...el.querySelectorAll('[aria-setsize]')]
          .map((node) => parseVirtualCount(node.getAttribute('aria-setsize')))
          .filter((n) => n != null);
        declared = sizes.length ? Math.max(...sizes) : null;
      }
      if (declared == null || declared < 40) continue;
      const visible = countVirtualRowsIn(el);
      if (visible < 2 || visible > 80) continue;
      if (declared < visible * 3) continue;
      return { visibleRows: visible, suggestedTotal: declared, reason: 'aria-rowcount', message: VIRTUAL_LIST_MESSAGE };
    }
    return null;
  };
  const isVirtualScrollable = (el) => {
    let overflowY = '';
    try {
      overflowY = getComputedStyle(el).overflowY || '';
    } catch {
      overflowY = '';
    }
    if (!overflowY) {
      const style = el.getAttribute('style') || '';
      const m = /overflow(?:-y)?\s*:\s*([^;]+)/i.exec(style);
      overflowY = m ? m[1].trim() : '';
    }
    if (!/(auto|scroll|overlay)/i.test(overflowY)) return false;
    const sh = el.scrollHeight || 0;
    const ch = el.clientHeight || 0;
    return ch > 40 && sh > ch * 2.2;
  };
  const detectScrollVirtualList = (root) => {
    const candidates = (root || document).querySelectorAll(
      'div, section, main, ul, table, [role="grid"], [role="listbox"]',
    );
    let best = null;
    for (const el of candidates) {
      if (!(el instanceof HTMLElement) || !isVirtualScrollable(el)) continue;
      const visible = countVirtualRowsIn(el);
      if (visible < 3 || visible > 60) continue;
      const heights = [];
      el.querySelectorAll('[role="row"], tr').forEach((row) => {
        const h = row.getBoundingClientRect?.().height || row.offsetHeight || 0;
        if (h >= 12 && h <= 200) heights.push(h);
      });
      if (!heights.length) {
        [...el.children].slice(0, 12).forEach((child) => {
          const h = child.getBoundingClientRect?.().height || child.offsetHeight || 0;
          if (h >= 12 && h <= 200) heights.push(h);
        });
      }
      if (!heights.length) continue;
      heights.sort((a, b) => a - b);
      const mid = heights[Math.floor(heights.length / 2)] || 32;
      const estimated = Math.floor(el.scrollHeight / mid);
      if (estimated < 40 || estimated < visible * 3) continue;
      const signal = {
        visibleRows: visible,
        suggestedTotal: estimated,
        reason: 'scroll-window',
        message: VIRTUAL_LIST_MESSAGE,
      };
      if (!best || (signal.suggestedTotal || 0) > (best.suggestedTotal || 0)) best = signal;
    }
    return best;
  };
  const SPA_LIST_MESSAGE =
    'Похоже на подгружаемый список. Прокрути ленту или нажми «Дособрать с страницы» после паузы — пока страница дорисует строки.';
  const SPA_LIST_NAME =
    /(^|[\s_-])(virtual(ized)?|virtuoso|react-window|react-virtual|recycle|infinite[-_]?scroll|lazy[-_]?list|windowed|virtualscroller|virtual-scroller)([\s_-]|$)/i;
  const detectSpaChromeVirtualList = (root) => {
    const hosts = (root || document).querySelectorAll(
      'div, section, main, ul, [role="list"], [role="grid"]',
    );
    for (const el of hosts) {
      if (!(el instanceof Element)) continue;
      const names = `${typeof el.className === 'string' ? el.className : ''} ${el.id || ''}`;
      if (!names.trim() || !SPA_LIST_NAME.test(names)) continue;
      const kids = el.querySelectorAll(
        '[role="row"], tr, article, li, [class*="card" i], [class*="item" i]',
      ).length;
      if (kids < 3) continue;
      return {
        visibleRows: kids,
        suggestedTotal: null,
        reason: 'spa-chrome',
        message: SPA_LIST_MESSAGE,
      };
    }
    return null;
  };
  const detectVirtualList = (root) =>
    detectAriaVirtualList(root) || detectScrollVirtualList(root) || detectSpaChromeVirtualList(root);
  /** §7.9: wait until DOM stops mutating before a SPA top-up snapshot. */
  const waitForDomSettle = (quietMs = 350, timeoutMs = 2000) =>
    new Promise((resolve) => {
      if (typeof MutationObserver === 'undefined') {
        resolve({ mutations: 0, settled: true });
        return;
      }
      let mutations = 0;
      let quietTimer = null;
      let done = false;
      const finish = (settled) => {
        if (done) return;
        done = true;
        if (quietTimer) clearTimeout(quietTimer);
        try {
          observer.disconnect();
        } catch {
          /* ignore */
        }
        resolve({ mutations, settled });
      };
      const bump = () => {
        if (quietTimer) clearTimeout(quietTimer);
        quietTimer = setTimeout(() => finish(true), quietMs);
      };
      const observer = new MutationObserver((list) => {
        mutations += list.length;
        bump();
      });
      try {
        observer.observe(document.documentElement || document.body, {
          childList: true,
          subtree: true,
          characterData: true,
        });
      } catch {
        finish(true);
        return;
      }
      bump();
      setTimeout(() => finish(false), timeoutMs);
    });

  /** §7.9 / §2: SPA walk plan + inner scroll host (extension gets longer settle). */
  const planSpaWalk = (pace, ext) => {
    const p = pace === 'showcase' && !ext ? 'long' : pace;
    if (p === 'short') {
      return {
        pace: 'short',
        steps: ext ? 18 : 12,
        waitMs: ext ? 320 : 280,
        quietMs: ext ? 320 : 220,
        timeoutMs: ext ? 1200 : 900,
        preferInnerHost: !!ext,
      };
    }
    if (p === 'long') {
      return {
        pace: 'long',
        steps: ext ? 160 : 120,
        waitMs: ext ? 420 : 350,
        quietMs: ext ? 400 : 220,
        timeoutMs: ext ? 1600 : 900,
        preferInnerHost: !!ext,
      };
    }
    if (p === 'showcase') {
      return {
        pace: 'showcase',
        steps: 220,
        waitMs: 480,
        quietMs: 550,
        timeoutMs: 2800,
        preferInnerHost: true,
      };
    }
    return {
      pace: 'normal',
      steps: ext ? 55 : 40,
      waitMs: ext ? 500 : 450,
      quietMs: ext ? 380 : 220,
      timeoutMs: ext ? 1400 : 900,
      preferInnerHost: !!ext,
    };
  };
  const findSpaScrollHost = (root) => {
    const hosts = (root || document).querySelectorAll(
      'div, section, main, ul, table, [role="grid"], [role="list"], [role="listbox"]',
    );
    let best = null;
    let bestScore = 0;
    for (const el of hosts) {
      if (!(el instanceof HTMLElement) || !isVirtualScrollable(el)) continue;
      const names = `${typeof el.className === 'string' ? el.className : ''} ${el.id || ''}`;
      const kids = el.querySelectorAll(
        '[role="row"], tr, article, li, [class*="card" i], [class*="item" i], [class*="tile" i]',
      ).length;
      if (kids < 2 && !SPA_LIST_NAME.test(names)) continue;
      const ratio = el.scrollHeight / Math.max(1, el.clientHeight);
      let score = kids * 2 + Math.min(40, ratio * 4);
      if (SPA_LIST_NAME.test(names)) score += 30;
      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    }
    return best;
  };
  const scrollSpaStep = (host) => {
    if (host instanceof HTMLElement) {
      const delta = Math.max(80, Math.floor(host.clientHeight * 0.85));
      host.scrollTop = Math.min(host.scrollHeight, host.scrollTop + delta);
      return;
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
  };
  const scrollHeightOfHost = (host) => {
    if (host instanceof HTMLElement) return host.scrollHeight || 0;
    return Math.max(document.documentElement.scrollHeight || 0, document.body?.scrollHeight || 0);
  };
  const spaWalkFingerprint = () => {
    const nodes = document.querySelectorAll(
      '[role="row"], tr, article, [class*="card" i], [class*="tile" i], figure, li',
    );
    const parts = [];
    const limit = Math.min(nodes.length, 80);
    for (let i = 0; i < limit; i++) {
      const t = (nodes[i].textContent || '').replace(/\s+/g, ' ').trim().slice(0, 80).toLowerCase();
      if (t) parts.push(t);
    }
    return nodes.length + '|' + parts.join('¶');
  };
  const updateSpaWalkStop = (state, height, fingerprint, addedRows) => {
    const next = { ...state };
    if (height <= state.lastHeight + 2) next.stableHeightHits += 1;
    else next.stableHeightHits = 0;
    next.lastHeight = height;
    if (fingerprint && state.lastFingerprint && fingerprint === state.lastFingerprint) {
      next.unchangedFpHits += 1;
    } else next.unchangedFpHits = 0;
    next.lastFingerprint = fingerprint || state.lastFingerprint;
    if (addedRows > 0) next.stepsWithoutNewRows = 0;
    else next.stepsWithoutNewRows += 1;
    const stop =
      (next.stableHeightHits >= 3 && next.unchangedFpHits >= 3) || next.stepsWithoutNewRows >= 5;
    return { stop, state: next };
  };

  const SCOPE_OUR = '[data-ch],[data-tp],[data-tx],[data-ch-textdoc],[data-ch-media]';
  const SCOPE_SORT_HINT =
    /сортир|упорядоч|sort|order|filter|фильтр|показат|сначала|по цене|по дате|по рейтинг/i;
  const cleanScopeLabel = (raw) => {
    const t = String(raw || '')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/^["«]+|["»]+$/g, '');
    if (t.length < 2 || t.length > 80) return '';
    if (/^(on|off|true|false|\d+)$/i.test(t)) return '';
    return t.length > 48 ? t.slice(0, 45).trimEnd() + '…' : t;
  };
  const scopeMessage = (kind, label) => {
    if (kind === 'tab') return 'Снято при вкладке «' + label + '»';
    if (kind === 'sort') return 'Снято при сортировке «' + label + '»';
    return 'Снято при фильтре «' + label + '»';
  };
  const scopeLabelOf = (el) => {
    const aria = cleanScopeLabel(el.getAttribute('aria-label') || '');
    if (aria) return aria;
    const title = cleanScopeLabel(el.getAttribute('title') || '');
    if (title) return title;
    return cleanScopeLabel(el.textContent || '');
  };
  const detectActiveTab = (root) => {
    const selected = [
      ...(root || document).querySelectorAll('[role="tab"][aria-selected="true"]'),
      ...(root || document).querySelectorAll('[role="tab"][aria-current="page"]'),
      ...(root || document).querySelectorAll('[role="tab"][aria-current="true"]'),
    ];
    for (const tab of selected) {
      if (tab.closest(SCOPE_OUR)) continue;
      const label = scopeLabelOf(tab);
      if (!label) continue;
      return { kind: 'tab', label, message: scopeMessage('tab', label) };
    }
    return null;
  };
  const detectActiveFilter = (root) => {
    const pressed = [
      ...(root || document).querySelectorAll('[aria-pressed="true"]'),
      ...(root || document).querySelectorAll('[role="radio"][aria-checked="true"]'),
      ...(root || document).querySelectorAll('[role="option"][aria-selected="true"]'),
    ];
    for (const elNode of pressed) {
      if (elNode.closest(SCOPE_OUR)) continue;
      if ((elNode.getAttribute('role') || '').toLowerCase() === 'tab') continue;
      const label = scopeLabelOf(elNode);
      if (!label) continue;
      const context =
        ((elNode.closest('[role="toolbar"], [role="group"], [role="listbox"], nav, form') || {}).textContent ||
          '') +
        ' ' +
        (elNode.getAttribute('name') || '') +
        ' ' +
        (elNode.id || '');
      if (!SCOPE_SORT_HINT.test(context) && !SCOPE_SORT_HINT.test(label) && label.length < 4) continue;
      const kind = SCOPE_SORT_HINT.test(label) && /сортир|сначала|по /i.test(label) ? 'sort' : 'filter';
      return { kind, label, message: scopeMessage(kind, label) };
    }
    return null;
  };
  const detectActiveSortSelect = (root) => {
    const selects = [...(root || document).querySelectorAll('select')];
    for (const sel of selects) {
      if (sel.closest(SCOPE_OUR)) continue;
      const meta =
        (sel.getAttribute('aria-label') || '') +
        ' ' +
        (sel.getAttribute('name') || '') +
        ' ' +
        (sel.id || '') +
        ' ' +
        ((sel.previousElementSibling && sel.previousElementSibling.textContent) || '');
      if (!SCOPE_SORT_HINT.test(meta) && !SCOPE_SORT_HINT.test(sel.className || '')) continue;
      const opt = (sel.selectedOptions && sel.selectedOptions[0]) || sel.options[sel.selectedIndex];
      if (!opt) continue;
      const label = cleanScopeLabel(opt.textContent || opt.label || '');
      if (!label || /^(выберите|choose|select|все|all|—|-)$/i.test(label)) continue;
      return { kind: 'sort', label, message: scopeMessage('sort', label) };
    }
    return null;
  };
  const detectCaptureScope = (root) =>
    detectActiveTab(root) || detectActiveFilter(root) || detectActiveSortSelect(root);
  const captureScopeMismatch = (captured, current) => {
    if (!captured || !captured.label || !current || !current.label) return '';
    if (captured.label === current.label && captured.kind === current.kind) return '';
    return 'В таблице — «' + captured.label + '», на сайте сейчас «' + current.label + '»';
  };
  const rememberCaptureScope = () => {
    capturedScope = detectCaptureScope(document);
    return capturedScope;
  };
  let capturePrefs = loadCapturePrefs();
  void hydrateCapturePrefsFromExt().then((prefs) => {
    if (prefs) capturePrefs = prefs;
  });
  const compactNumericCell = (raw) => {
    const n = parseRuNumber(raw);
    if (n === null) return raw;
    if (Number.isInteger(n)) {
      if (!Number.isSafeInteger(n)) return String(raw ?? '').trim();
      return String(n);
    }
    const s = String(n);
    if (!s.includes('e') && !s.includes('E')) return s;
    return n.toFixed(10).replace(/\.?0+$/, '');
  };
  const dropStickyHeaderDupes = (rows) => {
    if (!rows || rows.length < 3) return { rows: (rows || []).map((r) => [...r]), removed: 0 };
    const norm = (row) =>
      row
        .map((c) => String(c ?? '').trim().replace(/\s+/g, ' ').toLowerCase())
        .join('\t');
    const looksHead = (row) => {
      const filled = row.map((c) => String(c).trim()).filter(Boolean);
      if (filled.length < 2) return false;
      const nums = filled.filter((c) => /^\d+([.,]\d+)?$/.test(c.replace(/\s/g, ''))).length;
      if (nums >= Math.ceil(filled.length / 2)) return false;
      return filled.every((c) => c.length <= 40);
    };
    const out = [];
    let removed = 0;
    const head = norm(rows[0]);
    const headIsHeader = looksHead(rows[0]) && !!head;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (i > 0 && headIsHeader && norm(row) === head) {
        removed++;
        continue;
      }
      if (
        i > 0 &&
        out.length >= 1 &&
        looksHead(out[out.length - 1]) &&
        looksHead(row) &&
        norm(out[out.length - 1]) === norm(row)
      ) {
        removed++;
        continue;
      }
      out.push([...row]);
    }
    return { rows: out, removed };
  };
  const STOCK_EDGE = '(?:^|[^A-Za-zА-Яа-яЁё0-9])';
  const STOCK_EDGE_END = '(?=[^A-Za-zА-Яа-яЁё0-9]|$)';
  const classifyStockText = (text) => {
    const t = String(text || '').trim();
    if (!t) return '';
    if (new RegExp(STOCK_EDGE + '(нет\\s+в\\s+наличии|нету|sold\\s*out|out\\s+of\\s+stock|unavailable|недоступен[ао]?)' + STOCK_EDGE_END, 'i').test(t))
      return 'out';
    if (new RegExp(STOCK_EDGE + '(скоро(?:\\s+в\\s+продаже)?|ожидается|coming\\s+soon|pre-?order|предзаказ)' + STOCK_EDGE_END, 'i').test(t))
      return 'soon';
    if (new RegExp(STOCK_EDGE + '(под\\s+заказ|на\\s+заказ|to\\s+order)' + STOCK_EDGE_END, 'i').test(t))
      return 'order';
    if (new RegExp(STOCK_EDGE + '(в\\s+наличии|есть\\s+в\\s+наличии|in\\s+stock|available|доступен[ао]?)' + STOCK_EDGE_END, 'i').test(t))
      return 'ok';
    return '';
  };
  const stockLabel = (kind) => {
    if (kind === 'out') return 'Нет в наличии';
    if (kind === 'soon') return 'Скоро';
    if (kind === 'order') return 'Под заказ';
    if (kind === 'ok') return 'В наличии';
    return '';
  };
  const stripStockPhrase = (text) =>
    String(text || '')
      .replace(/нет\s+в\s+наличии|нету|sold\s*out|out\s+of\s+stock|unavailable|недоступен[ао]?/gi, ' ')
      .replace(/скоро(?:\s+в\s+продаже)?|ожидается|coming\s+soon|pre-?order|предзаказ/gi, ' ')
      .replace(/под\s+заказ|на\s+заказ|to\s+order/gi, ' ')
      .replace(/есть\s+в\s+наличии|в\s+наличии|in\s+stock|available|доступен[ао]?/gi, ' ')
      .replace(/[·|–—,/]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  const extractStockColumn = (rows) => {
    if (!rows || !rows.length) return { rows: rows || [], added: false, labeled: 0 };
    const looksHeader = (row) => {
      const filled = row.map((c) => String(c).trim()).filter(Boolean);
      if (!filled.length) return false;
      const titleish = filled.filter((c) =>
        /^(название|наименование|товар|цена|price|name|title|фото|код|id)$/i.test(c),
      ).length;
      return titleish >= 1 && !filled.some((c) => /^\d/.test(c));
    };
    const hasHeader = looksHeader(rows[0]);
    if (hasHeader && rows[0].some((c) => /^(наличие|статус|stock|availability)$/i.test(String(c).trim()))) {
      return { rows: rows.map((r) => [...r]), added: false, labeled: 0 };
    }
    const width = Math.max(0, ...rows.map((r) => r.length));
    let labeled = 0;
    const body = rows.map((row, ri) => {
      const next = [...row];
      while (next.length < width) next.push('');
      if (hasHeader && ri === 0) {
        next.push('Наличие');
        return next;
      }
      let kind = '';
      let col = -1;
      for (let c = 0; c < next.length; c++) {
        const found = classifyStockText(String(next[c] ?? ''));
        if (found) {
          kind = found;
          col = c;
          break;
        }
      }
      if (kind && col >= 0) {
        labeled++;
        next[col] = stripStockPhrase(String(next[col] ?? ''));
        next.push(stockLabel(kind));
      } else next.push('');
      return next;
    });
    if (!labeled) return { rows: rows.map((r) => [...r]), added: false, labeled: 0 };
    if (!hasHeader) {
      const head = Array.from({ length: width }, () => '');
      head.push('Наличие');
      body.unshift(head);
    }
    return { rows: body, added: true, labeled };
  };
  const formatRuDate = (d) => {
    const pad = (n) => String(n).padStart(2, '0');
    return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + '.' + d.getFullYear();
  };
  const resolveRelativeDate = (raw, now) => {
    const t = String(raw || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!t) return null;
    if (/^\d{1,2}[./]\d{1,2}([./]\d{2,4})?$/.test(t) || /^\d{4}-\d{2}-\d{2}/.test(t)) return null;
    const clock = now || new Date();
    const base = new Date(clock);
    base.setHours(0, 0, 0, 0);
    if (/^(сегодня|today)$/i.test(t)) return formatRuDate(base);
    if (/^(вчера|yesterday)$/i.test(t)) {
      const d = new Date(base);
      d.setDate(d.getDate() - 1);
      return formatRuDate(d);
    }
    if (/^(завтра|tomorrow)$/i.test(t)) {
      const d = new Date(base);
      d.setDate(d.getDate() + 1);
      return formatRuDate(d);
    }
    let m = /^(\d+)\s*(мин|минут[аы]?|min|minutes?)\s*назад$/i.exec(t);
    if (m) {
      const d = new Date(clock);
      d.setMinutes(d.getMinutes() - Number(m[1]));
      d.setHours(0, 0, 0, 0);
      return formatRuDate(d);
    }
    m = /^(\d+)\s*(час|часа|часов|h|hour|hours?)\s*назад$/i.exec(t);
    if (m) {
      const d = new Date(clock);
      d.setHours(d.getHours() - Number(m[1]));
      d.setHours(0, 0, 0, 0);
      return formatRuDate(d);
    }
    m = /^(\d+)\s*(дн(я|ей|ень)?|day|days?)\s*назад$/i.exec(t);
    if (m) {
      const d = new Date(base);
      d.setDate(d.getDate() - Number(m[1]));
      return formatRuDate(d);
    }
    m = /^(\d+)\s*(нед(ел[яи])?|week|weeks?)\s*назад$/i.exec(t);
    if (m) {
      const d = new Date(base);
      d.setDate(d.getDate() - Number(m[1]) * 7);
      return formatRuDate(d);
    }
    m = /^(\d+)\s*(мес(яц(а|ев)?)?|month|months?)\s*назад$/i.exec(t);
    if (m) {
      const d = new Date(base);
      d.setMonth(d.getMonth() - Number(m[1]));
      return formatRuDate(d);
    }
    return null;
  };
  const normalizeRelativeDates = (rows, now) => {
    const clock = now || new Date();
    let changed = 0;
    const next = rows.map((row) =>
      row.map((cell) => {
        const resolved = resolveRelativeDate(cell, clock);
        if (resolved == null) return cell;
        changed++;
        return resolved;
      }),
    );
    return { rows: next, changed };
  };
  const parsePriceCell = (raw) => {
    const s = String(raw || '').trim();
    if (!s || s === '—' || s === '-' || s === '–') return null;
    if (/[A-Za-zА-Яа-я]/.test(s) && !/[₽$€£]/.test(s) && !/(руб|usd|eur|gbp|долл|евро|от\s+\d|from\s+\d)/i.test(s)) {
      return null;
    }
    const from = /^(от|from|≈|~)\s+/i.test(s);
    const NUM_CHUNK = /-?\d{1,3}(?:[\s\u00a0]\d{3})*(?:[.,]\d+)?|-?\d+(?:[.,]\d+)?/g;
    const toNumber = (piece) => {
      const cleaned = piece.replace(/[\s\u00a0]/g, '').replace(/,/g, '.');
      if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
      const n = Number(cleaned);
      return Number.isFinite(n) ? n : null;
    };
    const detectCurrency = (slice) => {
      if (/₽|руб\.?|р\.|rub/i.test(slice)) return 'RUB';
      if (/\$|usd|долл/i.test(slice)) return 'USD';
      if (/€|eur|евро/i.test(slice)) return 'EUR';
      if (/£|gbp/i.test(slice)) return 'GBP';
      return undefined;
    };
    const nums = [...s.matchAll(NUM_CHUNK)]
      .map((m) => ({ text: m[0], index: m.index || 0, amount: toNumber(m[0]) }))
      .filter((c) => c.amount != null);
    if (!nums.length) return null;
    const rangeHit = /(\d[\d\s\u00a0.,]*)\s*[–—−-]\s*(\d[\d\s\u00a0.,]*)/.exec(s);
    if (rangeHit && nums.length >= 2) {
      const a = toNumber(rangeHit[1]);
      const b = toNumber(rangeHit[2]);
      if (a != null && b != null && a !== b) {
        return {
          kind: 'range',
          amount: Math.min(a, b),
          amountTo: Math.max(a, b),
          currency: detectCurrency(s),
        };
      }
    }
    const amount = nums[0].amount;
    const currency = detectCurrency(s);
    if (from) return { kind: 'from', amount, currency };
    return { kind: 'plain', amount, currency };
  };
  const formatPriceAmount = (n) => {
    if (Number.isInteger(n)) return String(n);
    const s = String(n);
    if (!/[eE]/.test(s)) return s;
    return n.toFixed(10).replace(/\.?0+$/, '');
  };
  const normalizePriceColumns = (rows) => {
    if (!rows || !rows.length) return { rows: rows || [], changed: 0, note: '' };
    let changed = 0;
    const next = rows.map((row) =>
      row.map((cell) => {
        const p = parsePriceCell(String(cell ?? ''));
        if (!p || p.kind === 'plain') return cell;
        changed++;
        return formatPriceAmount(p.amount);
      }),
    );
    return { rows: next, changed, note: changed ? 'цены «от» / диапазон → одно число' : '' };
  };
  const looksLikeSizeToken = (text) => {
    const t = String(text || '').trim();
    if (!t || t.length > 24) return false;
    if (/^(xxxs|xxs|xs|s|m|l|xl|xxl|xxxl|2xl|3xl|4xl|one\s*size|универсальный|onesize)$/i.test(t))
      return true;
    if (/^(размер\s*)?(\d{2}|\d{2}[.,]\d)\s*(eu|ru|uk|us|eur|см|cm|мм|mm)?$/i.test(t)) return true;
    if (/^(xxs|xs|s|m|l|xl|xxl|xxxl)(\s*[\/|·]\s*(xxs|xs|s|m|l|xl|xxl|xxxl))+$/i.test(t)) return true;
    if (/^\d{2}\s*[-–—]\s*\d{2}$/.test(t)) return true;
    return false;
  };
  const looksLikeColorToken = (text) => {
    const t = String(text || '').trim();
    if (!t || t.length > 28) return false;
    const COLOR =
      /^(чёрн(ый|ая|ое|ые)?|черн(ый|ая|ое|ые)?|бел(ый|ая|ое|ые)?|сер(ый|ая|ое|ые)?|красн(ый|ая|ое|ые)?|син(ий|яя|ее|ие)?|зелён(ый|ая|ое|ые)?|зелен(ый|ая|ое|ые)?|жёлт(ый|ая|ое|ые)?|желт(ый|ая|ое|ые)?|коричнев(ый|ая|ое|ые)?|розов(ый|ая|ое|ые)?|фиолетов(ый|ая|ое|ые)?|оранжев(ый|ая|ое|ые)?|бежев(ый|ая|ое|ые)?|голуб(ой|ая|ое|ые)?|бордов(ый|ая|ое|ые)?|black|white|grey|gray|red|blue|green|yellow|brown|pink|purple|orange|beige|navy|silver|gold|khaki)$/i;
    if (COLOR.test(t)) return true;
    const stripped = t.replace(/^(цвет|color)\s*[:\-–]?\s*/i, '').trim();
    return !!(stripped && stripped !== t && COLOR.test(stripped));
  };
  const looksLikeVariantToken = (text) => {
    const t = String(text || '').trim();
    if (!t) return false;
    if (parseRuNumber(t) !== null && !looksLikeSizeToken(t)) return false;
    if (looksLikeId(t) || looksLikeAuthorToken(t)) return false;
    return looksLikeSizeToken(t) || looksLikeColorToken(t);
  };
  const isVariantContinuationRow = (row) => {
    const cells = row.map((c) => String(c ?? '').trim()).filter(Boolean);
    if (!cells.length || cells.length > 4) return false;
    if (cells.some((c) => looksLikeTitle(c) && c.length >= 12 && /\s/.test(c))) return false;
    return cells.every(looksLikeVariantToken);
  };
  const mergeVariantContinuations = (rows) => {
    if (!rows || rows.length < 2) return { rows: rows || [], merged: 0 };
    const out = [];
    let merged = 0;
    const HEADERISH = /^(название|наименование|товар|name|title|тема|предмет|цена|price)$/i;
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i].map((c) => String(c ?? ''));
      const prev = out[out.length - 1];
      const prevTitle = String((prev && prev[0]) || '').trim();
      if (
        prev &&
        looksLikeTitle(prevTitle) &&
        !HEADERISH.test(prevTitle) &&
        isVariantContinuationRow(row)
      ) {
        const bits = row.map((c) => c.trim()).filter(Boolean);
        const title = String(prev[0] || '').trim();
        const titleLow = title.toLowerCase();
        const parts = titleLow.split(/\s*·\s*|\s+/);
        const fresh = bits.filter((b) => !parts.includes(b.toLowerCase()));
        if (fresh.length) {
          prev[0] = title + ' · ' + fresh.join(' · ');
        }
        merged++;
        continue;
      }
      out.push(row.slice());
    }
    return { rows: out, merged };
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
      const id = lines[idIdx + 1];
      const extra = lines
        .slice(1)
        .filter((_, index) => index !== idIdx)
        .join(' ')
        .trim();
      return { name, id, extra };
    }
    const paren = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(raw);
    if (paren) {
      const name = paren[1].trim();
      const id = paren[2].trim();
      if (name && looksLikeTitle(name) && looksLikeRecordId(id, true)) return { name, id, extra: '' };
    }
    const bits = raw.split(/\s+/);
    if (bits.length >= 2) {
      const last = bits[bits.length - 1];
      if (looksLikeRecordId(last, false)) {
        const name = bits.slice(0, -1).join(' ');
        if (looksLikeTitle(name)) return { name, id: last, extra: '' };
      }
    }
    return null;
  };
  const filledCells = (row) => row.map((cell) => String(cell || '').trim()).filter(Boolean);
  const numericRatio = (row) => {
    const cells = filledCells(row);
    if (!cells.length) return 0;
    return cells.filter((cell) => parseRuNumber(cell) !== null).length / cells.length;
  };
  const looksLikeHeaderRow = (row, following) => {
    const cells = filledCells(row);
    if (cells.length < 2) return false;
    if (numericRatio(row) > 0.34) return false;
    if (cells.some((cell) => cell.length > 42)) return false;
    if (splitNameAndId(String(row[0] || ''))) return false;
    const next = following.find((item) => filledCells(item).length >= 1);
    if (!next) return false;
    if (numericRatio(next) >= 0.25) return true;
    const head = String(row[0] || '').trim();
    const first = String(next[0] || '').trim();
    if (!head || !first) return false;
    if (looksLikeRecordId(first, true) || looksLikeTitle(first)) {
      if (/^(id|код|название|имя|раздел|наименование|задача)$/i.test(head)) return true;
      if (head.length <= 24 && head.length < first.length) return true;
    }
    return false;
  };
  const isSectionRow = (row) => {
    const cells = filledCells(row);
    if (cells.length !== 1) return false;
    const text = cells[0];
    if (text.length > 80 || parseRuNumber(text) !== null || looksLikeRecordId(text, true)) return false;
    return looksLikeTitle(text);
  };
  const padGrid = (list) => {
    const width = Math.max(0, ...list.map((row) => (row ? row.length : 0)));
    return list.map((row) => {
      const next = [...(row || [])];
      while (next.length < width) next.push('');
      return next;
    });
  };
  const shapeRecordGrid = (input) => {
    const source = (input || []).map((row) => (row || []).map((cell) => String(cell ?? '')));
    if (!source.length) return { rows: source, shaped: false, note: '' };
    const rows = padGrid(source);
    const headerIdx = rows.length >= 2 && looksLikeHeaderRow(rows[0], rows.slice(1)) ? 0 : -1;
    const body = rows.slice(headerIdx + 1);
    if (!body.length) return { rows, shaped: false, note: '' };
    const sectionFlags = body.map((row) => isSectionRow(row));
    const sectionCount = sectionFlags.filter(Boolean).length;
    const useSections = sectionCount >= 1 && body.length - sectionCount >= 2;
    let section = '';
    const data = [];
    for (let i = 0; i < body.length; i++) {
      if (useSections && sectionFlags[i]) {
        section = filledCells(body[i])[0] || section;
        continue;
      }
      data.push({ row: body[i], section: useSections ? section : '' });
    }
    if (!data.length) return { rows, shaped: false, note: '' };
    const dataRows = data.map((item) => item.row);
    const width = Math.max(0, ...dataRows.map((row) => row.length));
    let nameIdx = 0;
    let bestScore = -1;
    for (let col = 0; col < Math.min(width, 4); col++) {
      const values = dataRows.map((row) => String(row[col] || '').trim()).filter(Boolean);
      const titles = values.filter((value) => looksLikeTitle(value) || splitNameAndId(value)).length;
      if (titles > bestScore) {
        bestScore = titles;
        nameIdx = col;
      }
    }
    const columnIsIds = (col) => {
      const values = dataRows.map((row) => String(row[col] || '').trim()).filter(Boolean);
      if (!values.length) return false;
      return values.filter((value) => looksLikeRecordId(value, false)).length >= Math.ceil(values.length * 0.6);
    };
    const dedicated = columnIsIds(nameIdx + 1) ? nameIdx + 1 : -1;
    const splits = dataRows.map((row) => splitNameAndId(String(row[nameIdx] || '')));
    const splitHits = splits.filter((item, index) => {
      if (!item) return false;
      if (dedicated < 0) return true;
      return !String(dataRows[index][dedicated] || '').trim();
    }).length;
    const useSplit = splitHits >= 1 && splitHits >= Math.ceil(data.length * 0.4);
    const useId = dedicated >= 0 || useSplit;
    const extras = splits.map((item) => (useSplit && item ? item.extra : ''));
    const extraHits = extras.filter(Boolean).length;
    const useExtra = extraHits >= 2 && extraHits >= Math.ceil(data.length * 0.5);
    if (!useId && !useSections && !useExtra) return { rows, shaped: false, note: '' };
    const header = headerIdx >= 0 ? rows[headerIdx] : null;
    const restIndexes = [];
    for (let col = 0; col < rows[0].length; col++) {
      if (col === nameIdx || col === dedicated) continue;
      restIndexes.push(col);
    }
    const nameHeader = header ? String(header[nameIdx] || '').trim() || 'Название' : 'Название';
    const head = []
      .concat(useId ? ['ID'] : [])
      .concat([nameHeader])
      .concat(useSections ? ['Раздел'] : [])
      .concat(useExtra ? ['Пометка'] : [])
      .concat(header ? restIndexes.map((col) => String(header[col] || '').trim()) : restIndexes.map(() => ''));
    const out = [head];
    data.forEach((item, index) => {
      const split = useSplit ? splits[index] : null;
      let id = dedicated >= 0 ? String(item.row[dedicated] || '').trim() : '';
      let name = String(item.row[nameIdx] || '').trim();
      if (split && !id) {
        id = split.id;
        name = split.name;
      } else if (split && id) name = split.name || name;
      if (split && split.extra && !useExtra && name === split.name) name = name + ' · ' + split.extra;
      const extra = useExtra ? extras[index] || '' : '';
      const rest = restIndexes.map((col) => String(item.row[col] || '').trim());
      out.push(
        []
          .concat(useId ? [id] : [])
          .concat([name])
          .concat(useSections ? [item.section] : [])
          .concat(useExtra ? [extra] : [])
          .concat(rest),
      );
    });
    const note = [
      useId ? 'ID в первом столбце, затем название' : '',
      useSections ? 'разделы в своём столбце' : '',
      useExtra ? 'пометки отдельно' : '',
    ]
      .filter(Boolean)
      .join('. ');
    return { rows: padGrid(out), shaped: true, note };
  };
  const shapeSummarySheet = (input) => {
    const pairs = [];
    (input || []).forEach((row) => {
      const cells = (row || []).map((cell) => String(cell || '').trim()).filter(Boolean);
      if (cells.length < 2) return;
      if (/^(наименование|название)$/i.test(cells[0]) && /значение/i.test(cells[1] || '')) return;
      if (cells.length === 2 && parseRuNumber(cells[0]) === null) {
        pairs.push([cells[0], cells[1]]);
        return;
      }
      if (parseRuNumber(cells[1]) !== null && (looksLikeTitle(cells[0]) || cells[0].length <= 48)) {
        pairs.push([cells[0], cells[1]]);
        let index = 2;
        while (index < cells.length) {
          const label = cells[index];
          const value = cells[index + 1];
          if (value != null && parseRuNumber(label) === null && parseRuNumber(value) !== null) {
            pairs.push([label, value]);
            index += 2;
            continue;
          }
          if (parseRuNumber(label) !== null) {
            pairs.push(['', label]);
            index += 1;
            continue;
          }
          index += 1;
        }
      }
    });
    if (pairs.length < 2) return null;
    return [['Наименование', 'Значение']].concat(pairs);
  };
  const shortIdFromCode = (code) => {
    const match = String(code || '').match(/\d{3,}/);
    if (!match) return '';
    const n = Number(match[0]);
    return Number.isFinite(n) ? String(n) : '';
  };
  const isProjectCode = (text) => {
    const t = String(text || '').trim();
    if (!t || t.length > 40 || /\s/.test(t)) return false;
    return /^[A-Za-z]{1,8}\d{3,}(?:[-_][A-Za-z0-9-]+)+$/.test(t);
  };
  const compactShownNumber = (raw) => {
    const n = parseRuNumber(raw);
    if (n === null) return String(raw || '').trim();
    if (Number.isInteger(n)) return String(n);
    return String(n).replace('.', ',');
  };
  const projectParts = (cells) => {
    const row = (cells || []).map((cell) => String(cell || '').trim());
    let code = '';
    let codeAt = -1;
    let name = '';
    for (let i = 0; i < row.length; i++) {
      const cell = row[i] || '';
      if (!cell) continue;
      if (isProjectCode(cell)) {
        code = cell;
        codeAt = i;
        continue;
      }
      const split = splitNameAndId(cell);
      if (split && isProjectCode(split.id)) {
        code = split.id;
        codeAt = i;
        name = split.name;
      }
    }
    if (!code) return null;
    if (!name) {
      name =
        row.find((cell, index) => index !== codeAt && looksLikeTitle(cell) && !isProjectCode(cell)) || '';
    }
    const nameAt = name ? row.findIndex((cell) => cell === name || cell.indexOf(name) === 0) : -1;
    const restAt = [];
    row.forEach((_, index) => {
      if (index !== codeAt && index !== nameAt) restAt.push(index);
    });
    return {
      values: [shortIdFromCode(code), code, name].concat(restAt.map((index) => compactShownNumber(row[index] || ''))),
      nameAt,
      restAt,
    };
  };
  const splitProjectCells = (cells) => {
    const parts = projectParts(cells);
    return parts ? parts.values : null;
  };
  const shapeProjectTable = (input) => {
    const rows = (input || []).map((row) => (row || []).map((cell) => String(cell ?? '')));
    if (rows.length < 3) return { rows, shaped: false, note: '' };
    const headerIdx = looksLikeHeaderRow(rows[0], rows.slice(1)) ? 0 : -1;
    const body = rows.slice(headerIdx + 1);
    const already = body.filter(
      (row) => /^\d+$/.test(String(row[0] || '').trim()) && isProjectCode(String(row[1] || '')),
    ).length;
    if (already >= 3) return { rows, shaped: false, note: '' };
    const parts = body.map((row) => projectParts(row));
    if (parts.filter(Boolean).length < 3) return { rows, shaped: false, note: '' };
    const guide = parts.find(Boolean);
    const header = headerIdx >= 0 ? rows[headerIdx] : null;
    const nameHeader =
      header && guide.nameAt >= 0 ? String(header[guide.nameAt] || '').trim() || 'Название' : 'Название';
    const metricHeaders = guide.restAt.map((index) => (header ? String(header[index] || '').trim() : ''));
    const out = [['', '', nameHeader].concat(metricHeaders)];
    parts.forEach((item, index) => {
      if (item) out.push(item.values);
      else {
        const title = (body[index] || []).map((cell) => String(cell).trim()).find((cell) => looksLikeTitle(cell));
        if (title) out.push(['', '', title]);
      }
    });
    return { rows: padGrid(out), shaped: true, note: 'номер, код, название, затем остальные столбцы' };
  };
  const stackFactsAbove = (facts, table) => {
    const pairs = [];
    (facts || []).forEach((row) => {
      const cells = (row || []).map((cell) => String(cell || '').trim()).filter(Boolean);
      if (cells.length < 2) return;
      if (/^(наименование|название)$/i.test(cells[0]) && /значение/i.test(cells[1] || '')) return;
      if (parseRuNumber(cells[0]) !== null) return;
      pairs.push([cells[0], compactShownNumber(cells[1])]);
    });
    if (pairs.length < 2) return table;
    const width = Math.max(2, ...table.map((row) => row.length), 2);
    const padTo = (row) => {
      const next = row.slice();
      while (next.length < width) next.push('');
      return next;
    };
    return pairs.map(padTo).concat([padTo([])]).concat(table.map(padTo));
  };
  const PROJECT_CODE = /[A-Za-z]{1,8}\d{3,}(?:[-_][A-Za-z0-9-]+)+/;
  const gridIsSmashedShelf = (input) => {
    const cells = (input || [])
      .flatMap((row) => row || [])
      .map((cell) => String(cell || '').trim())
      .filter(Boolean);
    if (cells.length < 3) return false;
    const blobs = cells.filter((text) => {
      if (parseRuNumber(text) !== null) return false;
      const match = text.match(PROJECT_CODE);
      if (!match || match.index == null) return false;
      return parseGroupedAmounts(text.slice(match.index + match[0].length)).length >= 3;
    });
    return blobs.length >= 3 && blobs.length >= cells.length * 0.45;
  };
  const parseGroupedAmounts = (text) => {
    const tokens = String(text || '')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    const out = [];
    for (let i = 0; i < tokens.length; i++) {
      const cur = tokens[i];
      const next = tokens[i + 1];
      if (next && /^\d{1,3}$/.test(cur) && /^\d{3}$/.test(next)) {
        out.push(compactShownNumber(cur + next));
        i += 1;
        continue;
      }
      out.push(compactShownNumber(cur));
    }
    return out;
  };
  const explodeProjectBlobs = (input) => {
    const cells = (input || [])
      .flatMap((row) => row || [])
      .map((cell) => String(cell || '').trim())
      .filter(Boolean);
    const blobs = cells.filter((text) => {
      const match = text.match(PROJECT_CODE);
      if (!match || match.index == null) return false;
      return parseGroupedAmounts(text.slice(match.index + match[0].length)).length >= 3;
    });
    if (blobs.length < 3 || blobs.length < cells.length * 0.6) return { rows: input, shaped: false, note: '' };
    const records = [];
    let width = 3;
    blobs.forEach((text) => {
      const match = text.match(PROJECT_CODE);
      if (!match || match.index == null) return;
      const code = match[0];
      const name = text.slice(0, match.index).replace(/\s+/g, ' ').trim();
      const amounts = parseGroupedAmounts(text.slice(match.index + code.length));
      const row = [shortIdFromCode(code), code, name].concat(amounts);
      width = Math.max(width, row.length);
      records.push(row);
    });
    if (records.length < 3) return { rows: input, shaped: false, note: '' };
    const header = ['', '', 'Название'];
    while (header.length < width) header.push('');
    return {
      rows: padGrid([header].concat(records)),
      shaped: true,
      note: 'каждая позиция стала строкой: номер, код, название и числа',
    };
  };
  const isDashCell = (raw) => /^[—–−-]$/.test(String(raw || '').trim());
  const isAmountCell = (raw) => {
    const t = String(raw || '').trim();
    if (!t) return false;
    if (isDashCell(t)) return true;
    return parseRuNumber(t) !== null;
  };
  const peelAmount = (raw) => {
    const t = String(raw || '').trim();
    if (!t || isDashCell(t) || parseRuNumber(t) !== null || looksLikeId(t)) return t;
    if (/[eE][+\-]?\d+/.test(t)) return '';
    if (/^\d{13,}$/.test(t.replace(/[\s\u00a0]/g, ''))) return '';
    const parts = t.split(/\s+/);
    if (parts.length === 2) {
      const word = (s) => /^[A-Za-zА-Яа-яЁё]{1,8}$/.test(s);
      if (word(parts[0]) && (parseRuNumber(parts[1]) !== null || isDashCell(parts[1]))) return parts[1];
      if (word(parts[1]) && (parseRuNumber(parts[0]) !== null || isDashCell(parts[0]))) return parts[0];
    }
    return t;
  };
  const idTokenFrom = (text) => {
    const parts = String(text || '')
      .split(/[\s:|,;/]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const hit = parts.filter((p) => looksLikeId(p));
    return hit.length === 1 ? hit[0] : '';
  };
  const repairCatalogBody = (rows) => {
    if (!rows || rows.length < 4) return rows;
    let width = 0;
    rows.forEach((r) => {
      if (r.length > width) width = r.length;
    });
    const copy = rows.map((r) => {
      const next = [...r];
      while (next.length < width) next.push('');
      return next;
    });
    for (let c = 2; c < width; c++) {
      const filled = copy.map((r) => String(r[c] || '').trim()).filter(Boolean);
      if (filled.length < 4) continue;
      const amounts = filled.filter((v) => isAmountCell(v) || peelAmount(v) !== v).length;
      if (amounts < Math.ceil(filled.length * 0.6)) continue;
      copy.forEach((r) => {
        const peeled = peelAmount(r[c]);
        if (peeled !== String(r[c] || '').trim()) r[c] = peeled;
      });
    }
    copy.forEach((r) => {
      if (looksLikeId(String(r[1] || '').trim())) return;
      const token = idTokenFrom(r[0]);
      if (token) {
        const name = String(r[0])
          .split(token)
          .join(' ')
          .replace(/\s+/g, ' ')
          .replace(/^[\s:;,\-|]+|[\s:;,\-|]+$/g, '')
          .trim();
        if (looksLikeTitle(name)) {
          r[0] = name;
          r[1] = token;
        }
      }
      if (looksLikeId(String(r[1] || '').trim())) return;
      let idAt = -1;
      for (let c = 2; c < r.length; c++) {
        if (looksLikeId(String(r[c] || '').trim())) {
          idAt = c;
          break;
        }
      }
      if (idAt < 0) return;
      const between = r.slice(1, idAt).some((cell) => String(cell || '').trim());
      if (between) return;
      r[1] = r[idAt];
      r[idAt] = '';
    });
    const catalog = (r) => {
      const name = String(r[0] || '').trim();
      const id = String(r[1] || '').trim();
      if (!looksLikeTitle(name) || !looksLikeId(id)) return false;
      const rest = r.slice(2).map((cell) => String(cell || '').trim()).filter(Boolean);
      if (rest.length < 2) return false;
      return rest.filter((cell) => isAmountCell(cell)).length >= Math.ceil(rest.length * 0.6);
    };
    const idxs = [];
    copy.forEach((r, i) => {
      if (catalog(r)) idxs.push(i);
    });
    if (idxs.length < 4) return copy;
    const first = idxs[0];
    const last = idxs[idxs.length - 1];
    const drop = new Set();
    for (let i = first + 1; i < last; i++) {
      if (catalog(copy[i])) continue;
      const filled = copy[i].map((cell) => String(cell || '').trim()).filter(Boolean);
      if (!filled.length) {
        drop.add(i);
        continue;
      }
      const amounts = filled.filter((cell) => parseRuNumber(cell) !== null).length;
      const blob = filled.join(' ');
      const buried = idTokenFrom(blob);
      const banner = !!(buried && blob.replace(buried, '').trim().length >= 4);
      const stray = amounts === 0 && filled.length <= 2;
      if (banner || stray) drop.add(i);
    }
    if (!drop.size) return copy;
    return copy.filter((_, i) => !drop.has(i));
  };
  const applyCaptureModes = (rows, fragments, labels, code, mergePx) => {
    let note = '';
    let out = rows.map((r) => [...r]);
    // 5 November path for «Вся страница» and «Область»: columns from text position.
    // Newer readers (cards, glued cells, DOM) stay in this file for other pages.
    if (classicSpatial) {
      if (labels) {
        if (fragments && fragments.length) {
          const paired = pairLabelValues(fragments, mergePx || 10);
          if (paired.use) out = paired.rows;
          else note = 'не похоже на подписи над числами';
        } else note = 'не похоже на подписи над числами';
      }
      if (code) out = normalizeRows(out).rows;
      out = repairCatalogBody(out);
      return { rows: out, note };
    }
    const sticky = dropStickyHeaderDupes(out);
    if (sticky.removed) {
      out = sticky.rows;
      note = note || 'убрано ' + sticky.removed + ' повтор шапки';
    }
    const variants = mergeVariantContinuations(out);
    if (variants.merged) {
      out = variants.rows;
      note = note || 'размер/цвет в название (' + variants.merged + ')';
    }
    if (labels) {
      if (fragments && fragments.length) {
        const paired = pairLabelValues(fragments, mergePx || 10);
        if (paired.use) out = paired.rows;
        else note = 'не похоже на подписи над числами';
      } else note = 'не похоже на подписи над числами';
    }
    if (code) {
      const exploded = explodeProjectBlobs(out);
      if (exploded.shaped) {
        out = exploded.rows;
        note = note || exploded.note;
      }
      if (!exploded.shaped && looksLikeMetricStripGrid(out)) {
        out = reshapeMetricStrip(out);
        const sheet = shapeSummarySheet(out);
        if (sheet) {
          out = sheet;
          note = note || 'сводка: название и число';
        } else note = note || 'карточки показателей: по блокам, не по столбцам экрана';
      } else if (!exploded.shaped && looksLikeCardShelf(out)) {
        out = reshapeCardShelf(out);
        note = note || 'сетка товаров: по блокам, не по столбцам экрана';
      }
      out = ensureCatalogHeaders(
        normalizeRows(out, { scrubJunk: capturePrefs.scrubJunk }).rows,
      ).rows;
      const shapedGrid = shapeRecordGrid(out);
      if (shapedGrid.shaped) {
        out = shapedGrid.rows;
        note = note || shapedGrid.note;
      }
      const project = shapeProjectTable(out);
      if (project.shaped) {
        out = project.rows;
        note = note || project.note;
      }
    } else if (capturePrefs.scrubJunk) {
      out = normalizeRows(out, {
        scrubJunk: true,
        mergeIdRows: false,
        splitMultilineName: false,
        mergeMetricRows: false,
        dropEmpty: false,
        dropAllZeroMetrics: false,
      }).rows;
    }
    const stock = extractStockColumn(out);
    if (stock.added) {
      out = stock.rows;
      note = note || 'столбец «Наличие» (' + stock.labeled + ')';
    }
    const dates = normalizeRelativeDates(out);
    if (dates.changed) {
      out = dates.rows;
      note = note || 'даты «вчера» → календарь (' + dates.changed + ')';
    }
    const prices = normalizePriceColumns(out);
    if (prices.changed) {
      out = prices.rows;
      note = note || prices.note;
    }
    const dups = findDuplicateRows(out, true);
    if (dups.count) {
      note = note || 'повтор строк: ' + dups.count + ' (подсвечены)';
    }
    if (capturePrefs.pricesAsNumbers) {
      out = out.map((row) => row.map((cell) => compactNumericCell(cell)));
    }
    return { rows: out, note };
  };

  const pinnedDelta = (el, scrollY) => {
    let n = el;
    while (n && n !== document.documentElement) {
      const pos = getComputedStyle(n).position;
      if (pos === 'fixed') return null;
      if (pos === 'sticky') {
        let y = 0;
        let cur = n;
        let guard = 0;
        while (cur && guard++ < 25) {
          y += cur.offsetTop || 0;
          const next = cur.offsetParent;
          if (!next || next === cur) break;
          cur = next;
        }
        return n.getBoundingClientRect().top + scrollY - y;
      }
      n = n.parentElement;
    }
    return 0;
  };

  const collect = (region) => {
    const out = [], sx = scrollX, sy = scrollY, range = document.createRange();
    const hit = (cx, cy) => !region || (cx >= region.x1 && cx <= region.x2 && cy >= region.y1 && cy <= region.y2);
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) =>
        n.nodeValue.trim() && n.parentElement && !n.parentElement.closest(BAD) ? 1 : 2,
    });
    let n;
    while ((n = w.nextNode())) {
      const p = n.parentElement;
      if (insideHoverChrome(p)) continue;
      if (isInsidePageNavChrome(p)) continue;
      if (isInsidePrintOnly(p)) continue;
      if (p.checkVisibility && !p.checkVisibility({ checkVisibilityCSS: true })) continue;
      const shift = pinnedDelta(p, sy);
      if (shift == null) continue;
      range.selectNodeContents(n);
      const bb = range.getBoundingClientRect();
      if (!bb.width || !bb.height) continue;
      const top = bb.top + sy - shift;
      const bottom = bb.bottom + sy - shift;
      if (
        region &&
        (bb.right + sx < region.x1 ||
          bb.left + sx > region.x2 ||
          bottom < region.y1 ||
          top > region.y2)
      )
        continue;
      const s = n.nodeValue, re = /\S+/g;
      let m;
      while ((m = re.exec(s))) {
        range.setStart(n, m.index);
        range.setEnd(n, m.index + m[0].length);
        const r = range.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        const cx = (r.left + r.right) / 2 + sx;
        const cy = (r.top + r.bottom) / 2 + sy - shift;
        if (hit(cx, cy))
          out.push({ t: m[0], x1: r.left + sx, x2: r.right + sx, y: cy, h: r.height });
      }
    }
    document
      .querySelectorAll(
        'input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=button]),textarea,select',
      )
      .forEach((i) => {
        if (i.closest('[data-tx]')) return;
        const v = i.tagName === 'SELECT' ? i.selectedOptions[0]?.text || '' : i.value;
        const b = i.getBoundingClientRect();
        if (!v || !b.width || !b.height) return;
        const shift = pinnedDelta(i, sy);
        if (shift == null) return;
        const cx = (b.left + b.right) / 2 + sx;
        const cy = (b.top + b.bottom) / 2 + sy - shift;
        if (hit(cx, cy))
          out.push({ t: v.trim(), x1: b.left + sx, x2: b.right + sx, y: cy, h: Math.min(b.height, 20) });
      });
    return out;
  };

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
  const preferAmount = (prev, next) => {
    const a = String(prev || '').trim();
    const b = String(next || '').trim();
    if (!a) return b;
    if (!b) return a;
    const word = (s) => /^[A-Za-zА-Яа-яЁё]{1,8}$/.test(s);
    const num = (s) => parseRuNumber(s) !== null || /^[—–−-]$/.test(s);
    if (num(a) && word(b)) return a;
    if (word(a) && num(b)) return b;
    return joinFragmentText(a, b);
  };
  const build = (fr, mergePx, gapPx) => {
    if (!fr.length) return [];
    const hs = fr.map((f) => f.h).sort((a, b) => a - b);
    const tol = hs[Math.floor(hs.length / 2)] * 0.6;
    const sorted = [...fr].sort((a, b) => a.y - b.y);
    const rows = [];
    sorted.forEach((f) => {
      const l = rows[rows.length - 1];
      if (l && Math.abs(f.y - l.y) <= tol) {
        l.items.push(f);
        l.y = (l.y * (l.items.length - 1) + f.y) / l.items.length;
      } else rows.push({ y: f.y, items: [f] });
    });
    rows.forEach((r) => {
      r.items.sort((a, b) => a.x1 - b.x1);
      const m = [];
      r.items.forEach((it) => {
        const l = m[m.length - 1];
        if (l && it.x1 - l.x2 <= mergePx) {
          l.t = preferAmount(l.t, it.t);
          l.x2 = Math.max(l.x2, it.x2);
        } else m.push({ ...it });
      });
      r.items = m;
    });
    const all = rows.flatMap((r) => r.items);
    const minX = Math.floor(Math.min(...all.map((i) => i.x1)));
    const maxX = Math.ceil(Math.max(...all.map((i) => i.x2)));
    const W = Math.max(1, maxX - minX);
    const diff = new Int32Array(W + 3);
    all
      .filter((i) => i.x2 - i.x1 <= 0.6 * W)
      .forEach((i) => {
        diff[Math.max(0, Math.floor(i.x1 - minX))]++;
        diff[Math.min(W + 1, Math.ceil(i.x2 - minX) + 1)]--;
      });
    const thr = Math.floor(rows.length * 0.05), cuts = [];
    let c = 0, runStart = -1;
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
          cells[k] = cells[k] ? preferAmount(cells[k], it.t) : it.t;
        });
        return cells;
      })
      .filter((r) => r.some((cell) => cell));
  };

  const colsN = (g) => (g.length ? Math.max(...g.map((r) => r.length)) : 0);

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
  const ensureDocxLib = async () => {
    if (window.__CH_DocxLib?.buildDocx && window.__CH_DocxLib?.gridToDocTable) return window.__CH_DocxLib;
    window.__CH_DOCX_ONLY__ = true;
    try {
      const bundled = window.__CH_BUNDLE__?.sources?.['text-to-doc.js'];
      if (bundled) {
        (0, eval)(bundled);
      } else {
        const url = new URL('text-to-doc.js', toolsBase).href + '?' + Date.now();
        const code = await (await fetch(url)).text();
        (0, eval)(code);
      }
    } finally {
      try {
        delete window.__CH_DOCX_ONLY__;
      } catch {
        window.__CH_DOCX_ONLY__ = undefined;
      }
    }
    if (!window.__CH_DocxLib?.buildDocx) throw new Error('Word-библиотека не загрузилась');
    return window.__CH_DocxLib;
  };

  const currentRows = () =>
    studioApi?.getExportRows?.() || (studioApi ? studioApi.getRows() : grid);

  let excelBusy = false;
  const downloadExcel = async () => {
    if (excelBusy) {
      status.textContent = (status.textContent || '') + ' · уже скачиваю Excel';
      return;
    }
    const rows = currentRows();
    excelBusy = true;
    try {
      if (window.__CH_Studio?.downloadXlsx) {
        const ok = await window.__CH_Studio.downloadXlsx(rows, toolsBase);
        if (ok) {
          studioApi?.markExported?.();
          status.textContent = status.textContent.replace(/ · Excel.*$/, '') + ' · Excel .xlsx';
          return;
        }
      }
      const html = (window.__CH_Studio?.toExcelHtml || ((r) => {
        const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return '<html><head><meta charset="utf-8"></head><body><table border="1">' +
          r.map((row) => '<tr>' + row.map((c) => `<td>${esc(c)}</td>`).join('') + '</tr>').join('') +
          '</table></body></html>';
      }))(rows);
      const a = document.createElement('a');
      const url = URL.createObjectURL(new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel' }));
      a.href = url;
      a.download =
        window.__CH_Studio?.excelFileName?.(document.title, { fallback: 'таблица', ext: 'xls' }) ||
        'таблица_' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.xls';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      studioApi?.markExported?.();
      status.textContent = status.textContent.replace(/ · Excel.*$/, '') + ' · запасной .xls';
    } finally {
      excelBusy = false;
    }
  };

  const loadDocImage = async (url, sniffImage) => {
    try {
      const response = await fetch(url, { credentials: 'include', referrer: location.href });
      if (!response.ok) return null;
      const data = new Uint8Array(await response.arrayBuffer());
      if (data.length > 2_500_000) return null;
      const kind = sniffImage(data);
      if (!kind || !kind.width || !kind.height) return null;
      return { data, ext: kind.ext, width: kind.width, height: kind.height };
    } catch {
      return null;
    }
  };

  let wordBusy = false;
  let pdfBtn = null;
  const downloadWordTable = async () => {
    if (wordBusy) return;
    const rows = currentRows();
    if (!rows.length) {
      status.classList.add('ch-status-err');
      status.textContent = (status.textContent || '') + ' · таблица пустая';
      return;
    }
    wordBusy = true;
    try {
      const lib = await ensureDocxLib();
      const block = lib.gridToDocTable(rows);
      const urls = (block.rows || [])
        .flatMap((row) => row.map((cell) => cell.imageSrc).filter(Boolean));
      const unique = [...new Set(urls)].slice(0, 40);
      const images = {};
      let done = 0;
      let missed = 0;
      if (unique.length) {
        status.textContent = `В таблице: ${rows.length} строк · Word: картинки 0 из ${unique.length}`;
        for (const url of unique) {
          const image = await loadDocImage(url, lib.sniffImage);
          if (image) images[url] = image;
          else missed++;
          done++;
          status.textContent = `В таблице: ${rows.length} строк · Word: картинки ${done} из ${unique.length}`;
        }
      }
      const bytes = lib.buildDocx(
        [{ type: 'p', runs: [{ text: 'Таблица с экрана' }] }, block],
        { title: 'Таблица с экрана', source: location.href },
        images,
      );
      const a = document.createElement('a');
      const href = URL.createObjectURL(
        new Blob([bytes], {
          type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        }),
      );
      a.href = href;
      a.download = 'table_' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.docx';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(href);
      status.classList.remove('ch-status-err');
      status.textContent =
        `В таблице: ${rows.length} строк · Word готов` +
        (unique.length ? `: фото ${unique.length - missed}` + (missed ? `, не открылось ${missed}` : '') : '');
    } catch (err) {
      status.classList.add('ch-status-err');
      status.textContent =
        `В таблице: ${rows.length} строк · Word не собрался` +
        (err && err.message ? ': ' + err.message : '');
      wordBtn.style.display = 'none';
    } finally {
      wordBusy = false;
    }
  };

  let picsBusy = false;
  const downloadExcelWithPics = async () => {
    if (picsBusy) return;
    const rows = currentRows();
    const urls =
      window.__CH_Studio?.uniqueImageUrls?.(rows) ||
      rows.flatMap((row) => row.filter((c) => /^https?:\/\//i.test(String(c)) && /\.(jpe?g|png|webp|gif)/i.test(String(c))));
    if (!urls.length) {
      status.classList.add('ch-status-err');
      status.textContent =
        (status.textContent || '').replace(/\s*·\s*картинк.*$/i, '') +
        ' · нет столбца «Фото»';
      picsBtn.style.display = 'none';
      return;
    }
    if (!window.__CH_Studio?.downloadExcelWithImages) {
      status.classList.add('ch-status-err');
      status.textContent =
        (status.textContent || '') + ' · картинки в Excel недоступны';
      picsBtn.style.display = 'none';
      return;
    }
    picsBusy = true;
    try {
      status.textContent =
        `В таблице: ${rows.length} строк · собираю картинки: 0 из ${urls.length}`;
      const result = await window.__CH_Studio.downloadExcelWithImages(rows, (done, total) => {
        status.textContent = `В таблице: ${rows.length} строк · собираю картинки: ${done} из ${total}`;
      });
      const embedded = result?.embedded ?? 0;
      const missed = result?.missed ?? 0;
      studioApi?.markExported?.();
      status.classList.remove('ch-status-err');
      status.textContent =
        `В таблице: ${rows.length} строк · Excel с картинками: ${embedded}` +
        (missed ? `, не открылось: ${missed}` : '') +
        ' · файл .xls';
    } catch (err) {
      status.classList.add('ch-status-err');
      status.textContent =
        `В таблице: ${rows.length} строк · не удалось собрать картинки` +
        (err && err.message ? ': ' + err.message : '');
      picsBtn.style.display = 'none';
    } finally {
      picsBusy = false;
    }
  };

  const downloadCsv = () => {
    const rows = currentRows();
    if (!rows.length) {
      status.classList.add('ch-status-err');
      status.textContent = (status.textContent || '') + ' · таблица пустая';
      return;
    }
    if (window.__CH_Studio?.downloadCsvFile) {
      const ok = window.__CH_Studio.downloadCsvFile(rows, 'таблица');
      if (ok) {
        studioApi?.markExported?.();
        status.classList.remove('ch-status-err');
        status.textContent = status.textContent.replace(/ · CSV.*$/, '') + ' · CSV';
      } else {
        status.classList.add('ch-status-err');
        status.textContent = (status.textContent || '') + ' · CSV недоступен';
      }
      return;
    }
    const text = (window.__CH_Studio?.toCsv || ((r) => r.map((row) => row.map((c) => '"' + String(c).replace(/"/g, '""') + '"').join(';')).join('\n')))(rows);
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
      status.classList.add('ch-status-err');
      status.textContent = (status.textContent || '') + ' · таблица пустая';
      return;
    }
    if (window.__CH_Studio?.downloadMarkdownFile) {
      const ok = window.__CH_Studio.downloadMarkdownFile(rows, 'таблица');
      if (ok) {
        studioApi?.markExported?.();
        status.classList.remove('ch-status-err');
        status.textContent = status.textContent.replace(/ · Markdown.*$/, '') + ' · Markdown';
      } else {
        status.classList.add('ch-status-err');
        status.textContent = (status.textContent || '') + ' · Markdown недоступен';
      }
      return;
    }
    status.classList.add('ch-status-err');
    status.textContent = (status.textContent || '') + ' · Markdown недоступен';
  };

  const downloadPlainText = () => {
    const rows = currentRows();
    if (!rows.length) {
      status.classList.add('ch-status-err');
      status.textContent = (status.textContent || '') + ' · таблица пустая';
      return;
    }
    if (window.__CH_Studio?.downloadPlainTextFile) {
      const ok = window.__CH_Studio.downloadPlainTextFile(rows, 'таблица');
      if (ok) {
        studioApi?.markExported?.();
        status.classList.remove('ch-status-err');
        status.textContent = status.textContent.replace(/ · текст.*$/, '') + ' · текст';
      } else {
        status.classList.add('ch-status-err');
        status.textContent = (status.textContent || '') + ' · текст недоступен';
      }
      return;
    }
    status.classList.add('ch-status-err');
    status.textContent = (status.textContent || '') + ' · текст недоступен';
  };

  const downloadPdf = () => {
    const rows = currentRows();
    if (!rows.length) {
      status.classList.add('ch-status-err');
      status.textContent = (status.textContent || '') + ' · таблица пустая';
      return;
    }
    const esc = (value) =>
      String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    const html =
      '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Таблица</title>' +
      '<style>body{font:14px system-ui;margin:24px}table{border-collapse:collapse;width:100%}' +
      'td,th{border:1px solid #ccc;padding:6px 8px;vertical-align:top}th{background:#f4f4f4}</style></head><body><table>' +
      rows
        .map(
          (row, index) =>
            '<tr>' +
            row
              .map((cell) => (index === 0 ? '<th>' + esc(cell) + '</th>' : '<td>' + esc(cell) + '</td>'))
              .join('') +
            '</tr>',
        )
        .join('') +
      '</table><script>window.onload=function(){window.print()}<' + '/script></body></html>';
    const frame = document.createElement('iframe');
    frame.setAttribute('data-tx', '1');
    frame.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;border:0';
    document.body.appendChild(frame);
    const doc = frame.contentDocument;
    if (!doc) {
      frame.remove();
      status.classList.add('ch-status-err');
      status.textContent = (status.textContent || '') + ' · PDF не открылся';
      if (pdfBtn) pdfBtn.style.display = 'none';
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();
    status.classList.remove('ch-status-err');
    status.textContent = status.textContent.replace(/ · PDF.*$/, '') + ' · PDF: в окне печати выбери «Сохранить как PDF»';
    setTimeout(() => frame.remove(), 60000);
  };

  const downloadHtml = () => {
    const rows = currentRows();
    if (!rows.length) {
      status.classList.add('ch-status-err');
      status.textContent = (status.textContent || '') + ' · таблица пустая';
      return;
    }
    if (window.__CH_Studio?.downloadHtmlFile) {
      const ok = window.__CH_Studio.downloadHtmlFile(rows, 'таблица');
      if (ok) {
        studioApi?.markExported?.();
        status.classList.remove('ch-status-err');
        status.textContent = status.textContent.replace(/ · HTML.*$/, '') + ' · HTML';
      } else {
        status.classList.add('ch-status-err');
        status.textContent = (status.textContent || '') + ' · HTML недоступен';
      }
      return;
    }
    status.classList.add('ch-status-err');
    status.textContent = (status.textContent || '') + ' · HTML недоступен';
  };

  const copyTSV = async () => {
    const rows = currentRows();
    const s = (window.__CH_Studio?.toTsv || ((r) => r.map((row) => row.join('\t')).join('\n')))(rows);
    try {
      await navigator.clipboard.writeText(s);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = s;
      ta.setAttribute('data-tx', '1');
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    status.textContent = status.textContent.replace(/ · скопировано$/, '') + ' · скопировано';
  };

  const modal = el('div', '');
  modal.className = 'ch-panel ch-panel-studio ch-ui';
  modal.style.display = 'none';
  const studioTitle = el('div', '', 'Таблица');
  studioTitle.className = 'ch-panel-title';
  const status = el('div', '');
  status.className = 'ch-panel-status';
  const scopeTip = el('div', '');
  scopeTip.className = 'ch-panel-tip';
  scopeTip.setAttribute('data-ch-capture-scope', '1');
  scopeTip.style.display = 'none';
  const paintScopeTip = () => {
    const mismatch = captureScopeMismatch(capturedScope, detectCaptureScope(document));
    const text = mismatch || (capturedScope ? capturedScope.message : '');
    scopeTip.textContent = text;
    scopeTip.style.display = text ? 'block' : 'none';
  };
  const num = (v, cb) => {
    const i = el('input', 'width:60px;padding:4px;background:#0e0f12;color:var(--ch-text,#e8eaed);border:1px solid var(--ch-line,#2a3038);border-radius:4px');
    i.type = 'number';
    i.value = v;
    i.onchange = () => cb(+i.value || 0);
    return i;
  };
  const mIn = num(merge, (v) => {
    askRebuild(() => {
      merge = v;
    });
  });
  const gIn = num(gap, (v) => {
    askRebuild(() => {
      gap = v;
    });
  });
  const tune = el('div', 'display:none;gap:6px;align-items:center;flex-wrap:wrap', '');
  tune.append(el('span', '', 'Сливать слова ближе (px):'), mIn, el('span', '', 'Разделять столбцы дальше (px):'), gIn);
  const modeBtn = (label, on) => btn(label, '', on);
  const paintModes = () => {
    const canLabel = pairLabelValues(frags, Math.max(merge, 8)).use;
    if (!canLabel) labelValues = false;
    const raw = !labelValues && !codeColumn;
    setBtnOn(asIsBtn, raw);
    setBtnOn(codeBtn, codeColumn);
    labelBtn.style.display = canLabel ? '' : 'none';
    setBtnOn(labelBtn, labelValues);
  };
  const askStrip = el(
    'div',
    'display:none;gap:8px;align-items:center;flex-wrap:wrap;padding:6px 0;border-top:1px solid var(--ch-line,#2a3038);margin-top:4px',
    '',
  );
  askStrip.setAttribute('data-ch-ask', '1');
  const hideAskStrip = () => {
    askStrip.style.display = 'none';
    askStrip.replaceChildren();
  };
  const showLayoutAsk = () => {
    askStrip.replaceChildren(
      el('span', 'color:var(--ch-warn,#e6c07b);font-weight:500', LAYOUT_ASK_QUESTION),
      btn('Умная вёрстка', 'primary', () => {
        hideAskStrip();
        userPickedModes = true;
        dirty = false;
        codeColumn = true;
        labelValues = false;
        void rebuild();
      }),
      btn('Как на странице', '', () => {
        hideAskStrip();
        userPickedModes = true;
        dirty = false;
        codeColumn = false;
        labelValues = false;
        void rebuild();
      }),
    );
    askStrip.style.display = 'flex';
  };
  const askRebuild = (fn, question) => {
    const ask = question || 'Собрать таблицу заново? Правки в ячейках пропадут.';
    const run = () => {
      hideAskStrip();
      userPickedModes = true;
      dirty = false;
      fn();
      void rebuild();
    };
    if (!dirty) {
      run();
      return;
    }
    askStrip.replaceChildren(
      el('span', 'color:var(--ch-warn,#e6c07b);font-weight:500', ask),
      btn('Собрать заново', 'primary', run),
      btn('Оставить правки', '', () => {
        hideAskStrip();
      }),
    );
    askStrip.style.display = 'flex';
  };
  const asIsBtn = modeBtn('Как на странице', () =>
    askRebuild(() => {
      labelValues = false;
      codeColumn = false;
    }),
  );
  const codeBtn = modeBtn('Умная вёрстка', () =>
    askRebuild(() => {
      codeColumn = !codeColumn;
    }),
  );
  const labelBtn = modeBtn('Название над суммой', () =>
    askRebuild(() => {
      labelValues = !labelValues;
    }),
  );
  asIsBtn.title = 'Оставить таблицу как на странице, без перестройки';
  codeBtn.title =
    'Если рядом с названием есть код, ставит его в свой столбец. Остальные столбцы сдвигаются вместе.';
  labelBtn.title =
    'Для блоков, где название стоит над числом. Получается две колонки: название и сумма.';
  const view = el('div', '');
  view.className = 'ch-panel-body';

  const rebuild = async () => {
    const fromDom = !classicSpatial && !!(domCapture && domCapture.rows && domCapture.rows.length >= 2);
    const base = fromDom ? domCapture.rows.map((r) => [...r]) : build(frags, merge, gap);
    const shelf = looksLikeCardShelf(base);
    const metricStrip = looksLikeMetricStripGrid(base);
    const formHint = /показател/i.test(domCapture?.hint || '')
      ? 'metric-strip'
      : shelf
        ? 'card-shelf'
        : null;
    let pendingLayoutAsk = false;
    if (!userPickedModes) {
      const paired = !fromDom && frags.length ? pairLabelValues(frags, Math.max(merge, 8)) : { use: false, rows: base };
      labelValues = !!paired.use;
      const shaped = paired.use ? paired.rows : base;
      codeColumn = classicSpatial
        ? JSON.stringify(normalizeRows(shaped).rows) !== JSON.stringify(shaped)
        : shelf ||
          metricStrip ||
          JSON.stringify(normalizeRows(shaped).rows) !== JSON.stringify(shaped) ||
          shapeRecordGrid(shaped).shaped ||
          shapeProjectTable(shaped).shaped ||
          explodeProjectBlobs(shaped).shaped ||
          !!(domCapture && domCapture.summary && domCapture.summary.length >= 2);
      pendingLayoutAsk = false;
    }
    paintModes();
    const applied = applyCaptureModes(base, fromDom ? null : frags, labelValues, codeColumn, Math.max(merge, 8));
    rawGrid = base;
    grid = applied.rows;
    if (fromDom && capturePrefs.includeImages && Array.isArray(domCapture.photos) && domCapture.photos.some(Boolean)) {
      grid = attachPhotoColumn(grid, domCapture.photos, base.length);
    }
    const scrubbed = Math.max(0, base.length - grid.length);
    const layoutHint = fromDom
      ? domCapture.hint || ''
      : shelf
        ? 'Похоже на сетку товаров — умная вёрстка соберёт по строкам'
        : '';
    const photoNote =
      fromDom && capturePrefs.includeImages && grid[0] && String(grid[0][0]) === 'Фото'
        ? ' · столбец «Фото»'
        : fromDom && capturePrefs.includeImages && grid.some((r) => /^https?:\/\//i.test(String(r[0] || '')))
          ? ' · столбец «Фото»'
          : '';
    const virtualNote = detectVirtualList(document);
    const stillShort =
      virtualNote &&
      (virtualNote.suggestedTotal == null || grid.length < Math.min(virtualNote.suggestedTotal * 0.7, virtualNote.suggestedTotal - 5));
    const scopeNow = detectCaptureScope(document);
    const scopeClash = captureScopeMismatch(capturedScope, scopeNow);
    const scopeNote = scopeClash || (capturedScope ? capturedScope.message : '');
    const askNote = pendingLayoutAsk ? '. ' + LAYOUT_ASK_QUESTION : '';
    summaryGrid =
      domCapture && Array.isArray(domCapture.summary) && domCapture.summary.length >= 2
        ? domCapture.summary
        : null;
    if (summaryGrid) grid = stackFactsAbove(summaryGrid, grid);
    if (summaryBtn) summaryBtn.hidden = true;
    const viewRows = grid;
    status.textContent =
      `В таблице: ${grid.length} строк, ${colsN(grid)} столбцов` +
        photoNote +
        (scrubbed ? `. убрано ${scrubbed} лишних строк` : '') +
        (applied.note ? '. ' + applied.note : layoutHint ? '. ' + layoutHint : '') +
        askNote +
        (stillShort ? '. ' + virtualNote.message : '') +
        (scopeNote ? '. ' + scopeNote : '');
    paintScopeTip();
    try {
      const Studio = await ensureStudio();
      studioApi?.destroy?.();
      studioApi = Studio.mount(view, {
        rows: viewRows,
        onChange: () => {
          dirty = true;
          status.textContent = `В таблице: ${studioApi?.getRows?.().length || grid.length} строк · ячейки меняли вручную`;
        },
      });
    } catch (err) {
      view.replaceChildren(el('div', 'color:#f07178;padding:8px', err.message || String(err)));
    }
    refreshOptionalDownloads();
    if (pendingLayoutAsk) showLayoutAsk();
  };

  const hideStudio = () => {
    modal.style.display = 'none';
    studioApi?.destroy?.();
    studioApi = null;
    panel.style.display = 'flex';
  };
  let studioCollapsed = false;
  const fitStudioFull = () => {
    if (studioCollapsed || modal.dataset.chCollapsed === '1') return;
    const vp = window.__ch_panelGeom.layoutViewport();
    const pad = 12;
    modal.style.left = pad + 'px';
    modal.style.top = pad + 'px';
    modal.style.right = 'auto';
    modal.style.width = Math.max(420, Math.round(vp.width - pad * 2)) + 'px';
    modal.style.height = Math.max(320, Math.round(vp.height - pad * 2)) + 'px';
    modal.style.maxWidth = 'none';
    modal.style.maxHeight = 'none';
  };
  const showStudio = () => {
    panel.style.display = 'none';
    modal.style.display = 'flex';
    fitStudioFull();
  };
  const loadToolSource = async (fileName) => {
    const bundled = window.__CH_BUNDLE__?.sources?.[fileName];
    if (bundled) return bundled;
    const url = new URL(fileName, toolsBase).href + '?' + Date.now();
    const res = await fetch(url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.text();
  };
  let tableTab = null;
  const textHost = el('div', 'display:none;flex:1;min-height:0;flex-direction:column;overflow:auto');
  textHost.setAttribute('data-ch-text-host', '1');
  let textOpen = false;
  const showTablePane = () => {
    textOpen = false;
    view.style.display = '';
    textHost.style.display = 'none';
    rowLook.style.display = '';
    rowSave.style.display = '';
    if (tableTab) setBtnOn(tableTab, true);
    setBtnOn(textBtn, false);
    status.textContent = status.textContent.replace(/\s*· режим текста$/, '') || status.textContent;
  };
  const openTextView = async () => {
    textOpen = true;
    view.style.display = 'none';
    textHost.style.display = 'flex';
    rowLook.style.display = 'none';
    rowSave.style.display = 'none';
    if (tableTab) setBtnOn(tableTab, false);
    setBtnOn(textBtn, true);
    status.textContent = 'Режим текста. Правь текст как в документе. Таблица в тексте остаётся таблицей.';
    if (textHost.querySelector('[data-ch-textdoc]')) return;
    window.__CH_DOC_EMBED__ = true;
    window.__CH_DOC_MOUNT__ = textHost;
    window.__CH_SHOW_TABLE__ = showTablePane;
    window.__CH_CAPTURE__ = {
      mode: lastRegion ? 'region' : 'page',
      view: 'text',
      rect: lastRegion || undefined,
    };
    try {
      const code = await loadToolSource('text-to-doc.js');
      (0, eval)(code);
    } catch (err) {
      delete window.__CH_CAPTURE__;
      delete window.__CH_DOC_EMBED__;
      textHost.style.display = 'none';
      view.style.display = '';
      rowLook.style.display = '';
      rowSave.style.display = '';
      if (status?.isConnected) {
        status.textContent = 'Текст не открылся. Проверь сеть и нажми «Текст» ещё раз.';
      }
    }
  };
  const fromBookmark = () => !!window.__CH_FROM_BOOKMARK__;
  const backBtn = btn(fromBookmark() ? 'В меню' : 'Назад', '', () => {
    if (fromBookmark()) {
      window.__tx?.destroy?.();
      window.__ch_back_to_menu?.();
      return;
    }
    hideStudio();
  });
  backBtn.title = fromBookmark()
    ? 'Вернуться в меню закладки.'
    : 'Вернуться к выбору области. Инструмент останется.';
  const closer = btn('Столбцы ближе', '', () => {
    askRebuild(() => {
      gap = Math.max(4, gap - 4);
      gIn.value = String(gap);
    }, 'Собрать столбцы заново? Правки в ячейках пропадут.');
  });
  closer.title = 'Границы столбцов ближе. Пока не нажато, сетка как при первом запуске.';
  const wider = btn('Столбцы дальше', '', () => {
    askRebuild(() => {
      gap = gap + 4;
      gIn.value = String(gap);
    }, 'Собрать столбцы заново? Правки в ячейках пропадут.');
  });
  wider.title = 'Границы столбцов дальше. Пока не нажато, сетка как при первом запуске.';
  paintModes();
  let topUpBtnRef = null;
  const topUpFromPage = async () => {
    status.textContent =
      (status.textContent || '').replace(/\s*·\s*дособрал.*$/i, '').replace(/\s*·\s*подождал.*$/i, '') +
      ' · ждём подгрузку…';
    if (topUpBtnRef) topUpBtnRef.disabled = true;
    let waited = false;
    try {
      const quiet = window.__CH_EXT__ ? 500 : 350;
      const timeout = window.__CH_EXT__ ? 3000 : 2000;
      await waitForDomSettle(quiet, timeout);
      waited = true;
    } catch {
      /* ignore */
    }
    const snap = tryDomCapture(null);
    if (!snap || !snap.rows || snap.rows.length < 2) {
      status.textContent =
        (status.textContent || '').replace(/\s*·\s*ждём.*$/i, '') +
        ' · на странице таблицу не вижу — прокрути ленту и нажми ещё раз';
      if (topUpBtnRef) topUpBtnRef.disabled = false;
      paintScopeTip();
      return;
    }
    const scopeClash = captureScopeMismatch(capturedScope, detectCaptureScope(document));
    const applied = applyCaptureModes(snap.rows, null, labelValues, codeColumn, Math.max(merge, 8));
    let incoming = applied.rows;
    if (capturePrefs.includeImages && Array.isArray(snap.photos) && snap.photos.some(Boolean)) {
      incoming = attachPhotoColumn(incoming, snap.photos, snap.rows.length);
    }
    const current = studioApi?.getRows?.() || grid;
    const merged = mergeCaptureRows(current, incoming);
    const spa = detectVirtualList(document);
    if (!merged.added) {
      status.textContent =
        `В таблице: ${current.length} строк, ${colsN(current)} столбцов · ` +
        (waited ? 'подождали подгрузку — ' : '') +
        'новых строк на странице нет' +
        (spa ? '. ' + spa.message : '') +
        (scopeClash ? '. ' + scopeClash : '');
      if (topUpBtnRef) topUpBtnRef.disabled = false;
      paintScopeTip();
      return;
    }
    grid = merged.rows;
    rawGrid = snap.rows;
    domCapture = {
      rows: snap.rows,
      photos: snap.photos || [],
      hint: 'Дособрали с страницы после подгрузки',
    };
    if (studioApi?.setRows) {
      studioApi.setRows(merged.rows);
      dirty = true;
    } else {
      void rebuild();
    }
    status.textContent =
      `В таблице: ${merged.rows.length} строк, ${colsN(merged.rows)} столбцов · дособрали +${merged.added}` +
      (scopeClash ? '. ' + scopeClash : '');
    if (topUpBtnRef) topUpBtnRef.disabled = false;
    paintScopeTip();
  };
  const rowLook = el('div', '');
  rowLook.className = 'ch-panel-row';
  const rowSave = el('div', '');
  rowSave.className = 'ch-panel-row';
  const excelBtn = btn('Скачать Excel', 'success', downloadExcel);
  const picsBtn = btn('Excel с картинками', '', () => void downloadExcelWithPics());
  picsBtn.setAttribute('data-ch-excel-pics', '1');
  picsBtn.title =
    'Вставит миниатюры в файл .xls (до 40 штук). Файл тяжелее обычного Excel. Нужен столбец «Фото».';
  const wordBtn = btn('Скачать Word', '', () => void downloadWordTable());
  wordBtn.setAttribute('data-ch-table-word', '1');
  wordBtn.title =
    'Таблица в файл Word. Если есть столбец «Фото» — вставит миниатюры (до 40) и ссылку «Открыть».';
  const topUpBtn = btn('Дособрать с страницы', '', () => void topUpFromPage());
  topUpBtnRef = topUpBtn;
  topUpBtn.setAttribute('data-ch-top-up', '1');
  topUpBtn.title =
    'Ждёт, пока страница дорисует строки, снова читает таблицу и добавляет новые (ленивая лента / SPA). Уже снятые не дублирует.';
  const textBtn = btn('Текст', '', () => void openTextView());
  textBtn.title =
    'Текстовый вид: статья с разметкой. Таблицы на странице остаются таблицами. Скачать Word, PDF, текст или Markdown.';
  textBtn.setAttribute('data-ch-view-text', '1');
  const collapseBtn = btn('Свернуть', '', () => {
    studioCollapsed = !studioCollapsed;
    if (studioCollapsed) {
      modal.dataset.chCollapsed = '1';
      modal.style.left = 'auto';
      modal.style.right = '12px';
      modal.style.top = '12px';
      modal.style.width = '260px';
      modal.style.height = 'auto';
      status.style.display = 'none';
      scopeTip.style.display = 'none';
      rowLook.style.display = 'none';
      rowSave.style.display = 'none';
      askStrip.style.display = 'none';
      view.style.display = 'none';
      collapseBtn.textContent = 'Развернуть';
      collapseBtn.title = 'Снова открыть редактор на весь экран.';
      return;
    }
    delete modal.dataset.chCollapsed;
    status.style.display = '';
    rowLook.style.display = '';
    rowSave.style.display = '';
    view.style.display = '';
    collapseBtn.textContent = 'Свернуть';
    collapseBtn.title = 'Свернуть редактор и посмотреть саму страницу.';
    fitStudioFull();
  });
  collapseBtn.setAttribute('data-ch-studio-collapse', '1');
  collapseBtn.title = 'Свернуть редактор и посмотреть саму страницу.';
  const titleRow = el('div', 'display:flex;align-items:center;gap:8px;width:100%');
  tableTab = btn('Таблица', 'primary', () => {
    const wasSummary = showingSummary;
    showingSummary = false;
    showTablePane();
    if (wasSummary) void rebuild();
  });
  tableTab.title = 'Основная таблица: ID, название и остальные столбцы.';
  summaryBtn = btn('Сводка', '', () => {});
  summaryBtn.hidden = true;
  textBtn.hidden = true;
  textBtn.setAttribute('hidden', '');
  titleRow.append(tableTab, collapseBtn);
  const fold = (label, nodes) => {
    const wrap = el('div', 'display:flex;flex-direction:column;align-items:flex-start;gap:4px');
    const sheet = el(
      'div',
      'display:none;flex-wrap:wrap;gap:6px;padding:8px;background:#0e0f12;border:1px solid var(--ch-line,#2a3038);border-radius:8px;max-width:100%',
    );
    const toggle = btn(label, '', () => {
      const open = sheet.style.display !== 'flex';
      sheet.style.display = open ? 'flex' : 'none';
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    toggle.setAttribute('aria-expanded', 'false');
    nodes.forEach((node) => sheet.appendChild(node));
    wrap.append(toggle, sheet);
    return wrap;
  };
  [closer, wider].forEach((node) => {
    node.style.display = 'none';
  });
  rowLook.append(backBtn, asIsBtn, codeBtn, labelBtn, closer, wider);
  const mdBtn = btn('Скачать Markdown', '', downloadMarkdown);
  mdBtn.setAttribute('data-ch-table-md', '1');
  mdBtn.title = 'Таблица в файл .md (разметка для заметок и GitHub).';
  const txtBtn = btn('Скачать текст', '', downloadPlainText);
  txtBtn.setAttribute('data-ch-table-txt', '1');
  txtBtn.title = 'Таблица в обычный текст .txt (столбцы через Tab).';
  const htmlBtn = btn('Скачать HTML', '', downloadHtml);
  htmlBtn.setAttribute('data-ch-table-html', '1');
  htmlBtn.title = 'Чистая HTML-таблица .html — открыть в браузере или вставить на сайт.';
  tune.style.cssText =
    'display:none;flex-direction:column;gap:6px;padding:8px;background:var(--ch-bg,#171a1f);border:1px solid var(--ch-line,#2a3038);border-radius:8px;min-width:180px';
  const tuneBtn = btn('Границы ячеек', '', () => {
    tune.style.display = tune.style.display === 'flex' ? 'none' : 'flex';
  });
  tuneBtn.title =
    'Если столбцы съехали: первое число — насколько близкие слова сливать в одну ячейку, второе — где резать столбцы.';
  const tuneWrap = el('div', 'display:flex;flex-direction:column;gap:4px');
  tuneWrap.append(tuneBtn, tune);
  rowSave.append(
    excelBtn,
    wordBtn,
    fold('Ещё', [
      picsBtn,
      topUpBtn,
      btn('Скачать CSV', '', downloadCsv),
      mdBtn,
      (pdfBtn = btn('Скачать PDF', '', downloadPdf)),
      txtBtn,
      htmlBtn,
      btn('Копировать в Excel', '', copyTSV),
      tuneWrap,
    ]),
  );
  const imageUrlsIn = (rows) =>
    (window.__CH_Studio && window.__CH_Studio.uniqueImageUrls && window.__CH_Studio.uniqueImageUrls(rows)) ||
    (rows || []).flatMap((row) =>
      (row || []).filter(
        (cell) => /^https?:\/\//i.test(String(cell)) && /\.(jpe?g|png|webp|gif)/i.test(String(cell)),
      ),
    );
  const refreshOptionalDownloads = () => {
    picsBtn.style.display = imageUrlsIn(currentRows()).length ? '' : 'none';
  };
  let wordProbe = null;
  const wordCanLoad = () => {
    if (
      (window.__CH_BUNDLE__ && window.__CH_BUNDLE__.sources && window.__CH_BUNDLE__.sources['text-to-doc.js']) ||
      (window.__CH_DocxLib && window.__CH_DocxLib.buildDocx)
    ) {
      return Promise.resolve(true);
    }
    if (!wordProbe) {
      wordProbe = fetch(new URL('text-to-doc.js', toolsBase).href)
        .then((res) => !!res.ok)
        .catch(() => false);
    }
    return wordProbe;
  };
  void wordCanLoad().then((ok) => {
    wordBtn.style.display = ok ? '' : 'none';
  });
  refreshOptionalDownloads();
  modal.append(titleRow, status, scopeTip, rowLook, rowSave, askStrip, view, textHost);
  const GEOM_KEY = 'ch-panel-geom:tx-studio';
  const LEGACY_SIZE_KEY = 'ch-panel-size:tx-studio:' + location.host;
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
  const dragFrom = (handle, win) => {
    let on = false;
    let sx = 0;
    let sy = 0;
    let ox = 0;
    let oy = 0;
    handle.style.cursor = 'move';
    handle.addEventListener('mousedown', (e) => {
      if (e.target.closest('button,input,a')) return;
      on = true;
      const r = win.getBoundingClientRect();
      sx = e.clientX;
      sy = e.clientY;
      ox = r.left;
      oy = r.top;
      win.style.left = ox + 'px';
      win.style.top = oy + 'px';
      win.style.right = 'auto';
    });
    const onMove = (e) => {
      if (!on) return;
      win.style.left = ox + e.clientX - sx + 'px';
      win.style.top = oy + e.clientY - sy + 'px';
    };
    const onUp = () => {
      if (!on) return;
      on = false;
      const G = window.__ch_panelGeom;
      const rect = win.getBoundingClientRect();
      const limits = { minW: 420, minH: 280 };
      const s = G.clampSize(rect.width || 420, rect.height || 280, limits);
      const p = G.clampPosition(rect.left, rect.top, s.width, s.height);
      win.style.left = p.left + 'px';
      win.style.top = p.top + 'px';
      win.style.right = 'auto';
      saveGeom(win);
    };
    addEventListener('mousemove', onMove);
    addEventListener('mouseup', onUp);
    return () => {
      removeEventListener('mousemove', onMove);
      removeEventListener('mouseup', onUp);
    };
  };
  const stopDrag = dragFrom(studioTitle, modal);
  const Gm = window.__ch_panelGeom;
  const studioLimits = { minW: 420, minH: 280 };
  const clampSize = (w, h) => Gm.clampSize(w, h, studioLimits);
  const applyStudioClamp = () => fitStudioFull();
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

  let scrolling = false;
  const isEscKey = (e) => e.key === 'Escape' || e.key === 'Esc' || e.code === 'Escape';
  const onToolEsc = (e) => {
    if (!isEscKey(e)) return;
    if (root.querySelector('[style*="crosshair"]')) return; // region pick has own Esc
    e.preventDefault();
    e.stopPropagation();
    if (scrolling) {
      scrollStop = true;
      return;
    }
    if (modal.style.display === 'flex') {
      hideStudio();
      return;
    }
    requestClose();
  };
  addEventListener('keydown', onToolEsc, true);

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
  const flatTxt = (el) => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
  const padDom = (rows) => {
    const w = Math.max(0, ...rows.map((r) => r.length));
    return rows.map((r) => {
      const c = [...r];
      while (c.length < w) c.push('');
      return c;
    });
  };
  const rowsFromCssGridEl = (el) => {
    const cols = cssGridCols(el);
    if (cols < 2) return null;
    const kids = [...el.children].filter((c) => c.nodeType === 1);
    if (kids.length < cols * 2) return null;
    const rows = [];
    const photos = [];
    for (let i = 0; i + cols <= kids.length; i += cols) {
      const slice = kids.slice(i, i + cols);
      rows.push(slice.map(flatTxt));
      let best = null;
      if (capturePrefs.includeImages) {
        slice.forEach((cell) => {
          const src = pickBestImageIn(cell);
          if (src) best = src;
        });
      }
      photos.push(best);
    }
    return rows.length >= 2 ? { rows: padDom(rows), photos } : null;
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
  /** §7.8/§7.9: gallery figures → Подпись + Фото. */
  const rowsFromGalleryEl = (el) => {
    if (el.querySelector('table, [role="grid"], [role="table"]')) return null;
    const figures = [...el.querySelectorAll('figure')].filter((fig) => fig.querySelector('img'));
    const items = [];
    if (figures.length >= 4) {
      figures.forEach((fig, i) => {
        const img = fig.querySelector('img');
        if (!img) return;
        const src =
          pickBestImageIn(fig) ||
          img.getAttribute('src') ||
          img.getAttribute('data-src') ||
          '';
        const capEl = fig.querySelector('figcaption');
        const caption =
          (capEl && flatTxt(capEl)) ||
          (img.getAttribute('alt') || '').trim() ||
          `Картинка ${i + 1}`;
        if (!src && !caption) return;
        items.push({ caption, src: src || '' });
      });
    } else {
      const kids = [...el.children].filter((c) => c.nodeType === 1);
      const withImg = kids.filter((c) => c.querySelector('img'));
      if (withImg.length < 4 || withImg.length / Math.max(1, kids.length) < 0.6) return null;
      withImg.forEach((tile, i) => {
        const img = tile.querySelector('img');
        if (!img) return;
        const src = pickBestImageIn(tile) || img.getAttribute('src') || '';
        const caption =
          flatTxt(tile.querySelector('figcaption, .caption, .title') || tile).slice(0, 200) ||
          (img.getAttribute('alt') || '').trim() ||
          `Картинка ${i + 1}`;
        items.push({ caption, src: src || '' });
      });
    }
    if (items.length < 4) return null;
    return {
      rows: padDom([['Подпись', 'Фото'], ...items.map((it) => [it.caption, it.src])]),
      photos: [null, ...items.map((it) => it.src || null)],
    };
  };
  /** §7.7/§7.8: KPI strip — one card = one Excel row. */
  const leafTexts = (el) =>
    [...el.querySelectorAll('*')]
      .filter((e) => !e.children.length && flatTxt(e) && !e.closest('[data-tx]'))
      .map(flatTxt)
      .filter(Boolean);
  const rowsFromMetricStripEl = (el) => {
    const kids = [...el.children].filter((c) => c.nodeType === 1);
    if (kids.length < 2) return null;
    for (const kid of kids) {
      const nested = [...kid.children].filter((c) => c.nodeType === 1);
      if (nested.length < 2) continue;
      let hits = 0;
      for (const n of nested) {
        if (metricBlockToRow(leafTexts(n))) hits++;
      }
      if (hits >= 2 && hits >= nested.length * 0.6) return null;
    }
    const rows = [];
    for (const kid of kids) {
      const row = metricBlockToRow(leafTexts(kid));
      if (row) rows.push(row);
    }
    if (rows.length < 2 || rows.length < kids.length * 0.6) return null;
    return { rows: padDom(rows), photos: rows.map(() => null) };
  };
  /** §7.9: flex rows painted as a table (no &lt;table&gt;, no CSS Grid). */
  const rowsFromFlexTableEl = (el) => {
    const kids = [...el.children].filter((c) => c.nodeType === 1);
    if (kids.length < 2) return null;
    const flexRows = kids.filter(isFlexEl);
    if (flexRows.length < 2 || flexRows.length / kids.length < 0.7) return null;
    const rows = [];
    const photos = [];
    for (const row of flexRows) {
      const cells = [...row.children].filter((c) => c.nodeType === 1);
      if (cells.length < 2) continue;
      rows.push(cells.map(flatTxt));
      photos.push(capturePrefs.includeImages ? pickBestImageIn(row) : null);
    }
    if (rows.length < 2) return null;
    const widths = rows.map((r) => r.length);
    const mid = [...widths].sort((a, b) => a - b)[Math.floor(widths.length / 2)] || 0;
    if (mid < 2 || mid > 40) return null;
    const cons = widths.filter((w) => Math.abs(w - mid) <= 1).length / widths.length;
    if (cons < 0.6) return null;
    return { rows: padDom(rows), photos };
  };
  const rowsFromTableWithSpans = (table) => {
    const matrix = [];
    const filled = [];
    let expanded = false;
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
      if (skipHoverRow(tr)) return;
      for (const cell of [...tr.cells]) {
        const cs = Math.max(1, cell.colSpan || 1);
        const rs = Math.max(1, cell.rowSpan || 1);
        if (cs > 1 || rs > 1) expanded = true;
        const text = flatTxt(cell);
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
    const rows = padDom(matrix).filter((row) => row.some((c) => String(c).trim()));
    return { rows, expanded };
  };
  const rowsFromHtmlTableEl = (t) => {
    const photos = [];
    const hasSpan = [...t.querySelectorAll('td, th')].some(
      (cell) => cell.colSpan > 1 || cell.rowSpan > 1,
    );
    if (hasSpan) {
      const spanned = rowsFromTableWithSpans(t);
      [...t.rows].forEach((r) => {
        photos.push(capturePrefs.includeImages ? pickBestImageIn(r) : null);
      });
      while (photos.length < spanned.rows.length) photos.push(null);
      return {
        rows: spanned.rows,
        photos: photos.slice(0, spanned.rows.length),
        hint: spanned.expanded ? 'Объединённые ячейки развернули в столбцы' : '',
      };
    }
    const raw = [...t.rows]
      .filter((r) => !skipHoverRow(r))
      .map((r) => {
        const cells = [...r.cells].map(flatTxt);
        const photo = capturePrefs.includeImages ? pickBestImageIn(r) : null;
        return { cells, photo };
      });
    const kept = raw.filter((row) => row.cells.some((c) => c) || row.photo);
    kept.forEach((row) => photos.push(row.photo));
    return { rows: padDom(kept.map((row) => row.cells)), photos, hint: '' };
  };
  const hitsRegion = (el, region) => {
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return false;
    if (!region) return true;
    const left = r.left + scrollX;
    const right = r.right + scrollX;
    const top = r.top + scrollY;
    const bottom = r.bottom + scrollY;
    return !(right < region.x1 || left > region.x2 || bottom < region.y1 || top > region.y2);
  };
  /** §7.8: whole page with table + article (or shelf) → ask to outline a region. */
  const scanMixedPage = () => {
    if (!document.body) return null;
    let hasTable = false;
    let hasArticle = false;
    let hasShelf = false;
    document.querySelectorAll('table, [role="grid"], [role="table"]').forEach((el) => {
      if (el.closest('[data-tx], nav, aside, [role="navigation"]')) return;
      hasTable = true;
    });
    document.querySelectorAll('article.post, article.entry, .post, .entry, [class*="article" i]').forEach((el) => {
      if (el.closest('nav, aside')) return;
      if (el.querySelectorAll('p').length >= 5) hasArticle = true;
    });
    if (document.querySelectorAll('article, [class*="card" i], [class*="tile" i]').length >= 3) {
      hasShelf = true;
    }
    const kinds = [hasTable, hasArticle, hasShelf].filter(Boolean).length;
    if (kinds < 2) return null;
    return 'На странице несколько блоков — лучше обвести нужную область';
  };
  const scoreInMain = (el, base) => {
    let s = base;
    if (el.closest('main, [role="main"], #content, .content, #main')) s += 40;
    return s;
  };
  /** Prefer structured DOM over pure spatial text when confidence is high (§7.9). */
  const tryDomCapture = (region) => {
    let best = null;
    let skippedNav = false;
    let skippedPrint = false;
    document.querySelectorAll('table').forEach((t) => {
      if (!hitsRegion(t, region) || t.closest('[data-tx]')) return;
      if (shouldSkipNavCapture(t)) {
        skippedNav = true;
        return;
      }
      if (shouldSkipPrintCapture(t)) {
        skippedPrint = true;
        return;
      }
      const got = rowsFromHtmlTableEl(t);
      if (got.rows.length < 2 || colsN(got.rows) < 2) return;
      const score = scoreInMain(
        t,
        got.rows.length * colsN(got.rows) + (got.photos.some(Boolean) ? 2 : 0),
      );
      if (!best || score > best.score)
        best = {
          el: t,
          rows: got.rows,
          photos: got.photos,
          hint: got.hint || '',
          score,
          confidence: 0.95,
        };
    });
    document.querySelectorAll('[role="grid"], [role="table"]').forEach((g) => {
      if (!hitsRegion(g, region) || g.closest('[data-tx]')) return;
      if (shouldSkipNavCapture(g)) {
        skippedNav = true;
        return;
      }
      if (shouldSkipPrintCapture(g)) {
        skippedPrint = true;
        return;
      }
      const rowEls = [...g.querySelectorAll('[role="row"]')].filter((row) => !skipHoverRow(row));
      if (rowEls.length < 2) return;
      const mapped = rowEls
        .map((row) => ({
          cells: [
            ...row.querySelectorAll('[role="gridcell"], [role="columnheader"], [role="cell"]'),
          ].map(flatTxt),
          photo: capturePrefs.includeImages ? pickBestImageIn(row) : null,
        }))
        .filter((row) => row.cells.length);
      const rows = padDom(mapped.map((row) => row.cells));
      const photos = mapped.map((row) => row.photo);
      if (rows.length < 2 || colsN(rows) < 2) return;
      const score = scoreInMain(g, rows.length * colsN(rows) + (photos.some(Boolean) ? 2 : 0));
      if (!best || score > best.score)
        best = {
          el: g,
          rows,
          photos,
          hint: 'Собрали по ролям таблицы на странице',
          score,
          confidence: 0.9,
        };
    });
    document.querySelectorAll('div, section, main, ul').forEach((node) => {
      if (!hitsRegion(node, region) || node.closest('[data-tx]') || node.closest('table')) return;
      if (shouldSkipNavCapture(node)) {
        skippedNav = true;
        return;
      }
      if (shouldSkipPrintCapture(node)) {
        skippedPrint = true;
        return;
      }
      const got = rowsFromCssGridEl(node);
      if (got) {
        const score = scoreInMain(
          node,
          got.rows.length * colsN(got.rows) + (got.photos.some(Boolean) ? 2 : 0),
        );
        if (!best || score > best.score)
          best = {
            el: node,
            rows: got.rows,
            photos: got.photos,
            hint: 'Похоже на таблицу из блоков (CSS Grid)',
            score,
            confidence: 0.85,
          };
        return;
      }
      const metricGot = rowsFromMetricStripEl(node);
      if (metricGot) {
        const score = scoreInMain(node, metricGot.rows.length * colsN(metricGot.rows) * 1.1);
        if (!best || score > best.score)
          best = {
            el: node,
            rows: metricGot.rows,
            photos: metricGot.photos,
            hint: 'Похоже на карточки показателей — одна карточка = одна строка Excel',
            score,
            confidence: 0.87,
          };
        return;
      }
      const flexGot = rowsFromFlexTableEl(node);
      if (flexGot) {
        const score = scoreInMain(
          node,
          flexGot.rows.length * colsN(flexGot.rows) + (flexGot.photos.some(Boolean) ? 2 : 0),
        );
        if (!best || score > best.score)
          best = {
            el: node,
            rows: flexGot.rows,
            photos: flexGot.photos,
            hint: 'Похоже на таблицу из блоков (Flex)',
            score,
            confidence: 0.84,
          };
        return;
      }
      const gal = rowsFromGalleryEl(node);
      if (!gal) return;
      const score = scoreInMain(
        node,
        gal.rows.length * colsN(gal.rows) + (gal.photos.some(Boolean) ? 2 : 0),
      );
      if (!best || score > best.score)
        best = {
          el: node,
          rows: gal.rows,
          photos: gal.photos,
          hint: 'Похоже на галерею — строки по картинкам или подписям',
          score,
          confidence: 0.82,
        };
    });
    const elementKids = (el) =>
      [...el.children].filter((child) => child.nodeType === 1 && !/^(script|style|svg|button|input)$/i.test(child.tagName));
    const blockText = (el) => {
      const kids = elementKids(el);
      if (kids.length >= 2 && kids.length <= 6) {
        const lines = kids.map((kid) => flatTxt(kid)).filter(Boolean);
        if (lines.length >= 2) return lines.join('\n');
      }
      return flatTxt(el);
    };
    const cellIsMush = (text) => {
      const t = String(text || '').trim();
      if (!t) return false;
      if (t.length > 180) return true;
      if (parseRuNumber(t) !== null) return false;
      return t.split(/\s+/).filter((word) => parseRuNumber(word) !== null).length >= 2;
    };
    const rowsFromRowBlocksEl = (parent) => {
      if (!parent || parent.closest('table, [role="grid"], [role="table"], [data-tx]')) return null;
      if (rowsFromCssGridEl(parent) || rowsFromFlexTableEl(parent)) return null;
      const kids = elementKids(parent);
      if (kids.length < 3) return null;
      const rows = kids
        .map((row) => {
          let cells = elementKids(row);
          if (cells.length === 1 && elementKids(cells[0]).length >= 2) cells = elementKids(cells[0]);
          if (cells.length >= 2) return cells.map(blockText);
          const only = blockText(row);
          return only ? [only] : [];
        })
        .filter((row) => row.some((cell) => String(cell || '').trim()));
      if (rows.length < 3) return null;
      const wide = rows.filter((row) => row.map((cell) => String(cell || '').trim()).filter(Boolean).length >= 2);
      if (wide.length < 3) return null;
      const widths = wide.map((row) => row.length);
      const mid = [...widths].sort((a, b) => a - b)[Math.floor(widths.length / 2)] || 0;
      if (mid < 3 || mid > 40) return null;
      if (widths.filter((width) => Math.abs(width - mid) <= 1).length / widths.length < 0.6) return null;
      const padded = padDom(rows);
      let mush = 0;
      let total = 0;
      let mushRows = 0;
      padded.forEach((row) => {
        let rowMush = false;
        row.forEach((cell) => {
          if (!String(cell || '').trim()) return;
          total += 1;
          if (cellIsMush(cell)) {
            mush += 1;
            rowMush = true;
          }
        });
        if (rowMush) mushRows += 1;
      });
      if (mushRows >= 2 || (total && mush / total >= 0.2)) return null;
      const numericRows = padded.filter((row) => row.some((cell) => parseRuNumber(cell) !== null)).length;
      if (numericRows < Math.max(2, Math.floor(padded.length * 0.3))) return null;
      if (padded.length >= 3 && colsN(padded) <= 4 && !looksLikeHeaderRow(padded[0], padded.slice(1))) {
        const titles = padded.filter((row) => looksLikeTitle(String(row[0] || ''))).length;
        if (titles >= Math.ceil(padded.length * 0.6)) return null;
      }
      return padded;
    };
    const rowsFromCardGroupsEl = (parent) => {
      if (!parent || parent.closest('table, [data-tx]')) return null;
      const kids = elementKids(parent);
      if (kids.length < 4) return null;
      const linesOf = (el) => {
        const kidsOf = elementKids(el);
        if (kidsOf.length >= 2) {
          const lines = kidsOf.map((kid) => flatTxt(kid)).filter(Boolean);
          if (lines.length >= 2) return lines;
        }
        return flatTxt(el).split(/\n/).map((line) => line.trim()).filter(Boolean);
      };
      const isCard = (el) => {
        const lines = linesOf(el);
        if (lines.length < 2 || lines.length > 8) return false;
        const id = lines.find((line) => looksLikeRecordId(line, true));
        const title = lines.find((line) => line !== id && looksLikeTitle(line));
        if (!title || !id) return false;
        return lines.filter((line) => parseRuNumber(line) !== null).length <= 2;
      };
      const cards = kids.filter(isCard);
      if (cards.length < 4 || cards.length / kids.length < 0.45) return null;
      let section = '';
      const body = [];
      kids.forEach((kid) => {
        if (!isCard(kid)) {
          const text = flatTxt(kid);
          if (text && text.length <= 80 && looksLikeTitle(text) && !looksLikeRecordId(text, true)) section = text;
          return;
        }
        const lines = linesOf(kid);
        const id = lines.find((line) => looksLikeRecordId(line, true)) || '';
        const name = lines.find((line) => line !== id && looksLikeTitle(line)) || '';
        const extra = lines.filter((line) => line !== id && line !== name).join(' ').trim();
        body.push([id, extra ? name + ' · ' + extra : name, section]);
      });
      if (body.length < 4) return null;
      const hasSection = body.some((row) => row[2]);
      const header = hasSection ? ['ID', 'Название', 'Раздел'] : ['ID', 'Название'];
      return padDom([header].concat(hasSection ? body : body.map((row) => row.slice(0, 2))));
    };
    const rowsFromLabelPanelEl = (el) => {
      if (!el || el.closest('table, [data-tx]')) return null;
      const kids = elementKids(el);
      if (kids.length < 2 || kids.length > 24) return null;
      const pairs = [];
      kids.forEach((kid) => {
        const cells = elementKids(kid);
        if (cells.length >= 2) {
          const label = flatTxt(cells[0]);
          const value = flatTxt(cells[1]);
          if (label && value && parseRuNumber(label) === null) pairs.push([label, value]);
          return;
        }
        const lines = flatTxt(kid).split(/\n/).map((line) => line.trim()).filter(Boolean);
        if (lines.length === 2 && parseRuNumber(lines[0]) === null) pairs.push(lines);
      });
      if (pairs.length < 2 || pairs.length < kids.length * 0.6) return null;
      return pairs;
    };
    const considerStructure = (el, rows, hint, confidence) => {
      if (!hitsRegion(el, region) || !rows || rows.length < 2) return;
      const score = scoreInMain(el, rows.length * colsN(rows));
      if (!best || score > best.score)
        best = { el, rows, photos: rows.map(() => null), hint, score, confidence };
    };
    document.querySelectorAll('div, section, main, ul, ol').forEach((node) => {
      if (!hitsRegion(node, region) || node.closest('[data-tx], table')) return;
      if (shouldSkipNavCapture(node) || shouldSkipPrintCapture(node)) return;
      const blocks = rowsFromRowBlocksEl(node);
      if (blocks) {
        considerStructure(node, blocks, 'Собрали по строкам: ячейки не склеены в одну строку', 0.9);
        return;
      }
      const grouped = rowsFromCardGroupsEl(node);
      if (grouped) considerStructure(node, grouped, 'Каждая карточка — строка: сначала ID, потом название', 0.86);
    });
    // §8.7: keep mid-confidence guesses (ask band); drop only below 40%.
    if (!best || best.confidence < LAYOUT_ASK_FLOOR) return null;
    const mixedHint = region ? null : scanMixedPage();
    const extraNotes = [
      skippedNav ? 'меню / боковую колонку не брали' : '',
      skippedPrint ? 'версию для печати не брали — сняли экран' : '',
      mixedHint || '',
    ].filter(Boolean);
    const summaryPairs = [];
    document.querySelectorAll('div, section, aside, ul').forEach((el) => {
      if (!hitsRegion(el, region) || el.closest('[data-tx]')) return;
      if (shouldSkipNavCapture(el) || shouldSkipPrintCapture(el)) return;
      if (best.el && (el === best.el || best.el.contains(el) || el.contains(best.el))) return;
      const pairs = rowsFromLabelPanelEl(el);
      if (pairs) summaryPairs.push(...pairs);
    });
    const summary = shapeSummarySheet(summaryPairs);
    const hint = [best.hint || '', summary ? 'над таблицей названия и числа' : '', ...extraNotes]
      .filter(Boolean)
      .join('. ');
    if (gridIsSmashedShelf(best.rows)) {
      return {
        rows: [],
        photos: [],
        hint: 'Столбцы собраны по расположению на экране',
        summary: summary || null,
        confidence: 0.55,
      };
    }
    return {
      rows: best.rows,
      photos: best.photos || [],
      hint,
      summary: summary || null,
      confidence: best.confidence,
    };
  };

  const run = (region) => {
    lastRegion = region || null;
    rememberCaptureScope();
    userPickedModes = false;
    hideAskStrip();
    classicSpatial = true;
    domCapture = null;
    frags = collect(region);
    if (!frags.length && !(domCapture && domCapture.rows && domCapture.rows.length)) {
      if (window.__CH_FROM_BOOKMARK__) {
        showStudio();
        status.textContent =
          'На странице не нашлось сетки. Обведи другой кусок или вернись в меню.';
        captureConfidence = null;
        return;
      }
      setScrollNote('В этой области таблица не нашлась');
      captureConfidence = null;
      return;
    }
    if (!domCapture) {
      for (const [m, g] of [
        [merge, gap],
        [6, 10],
        [5, 8],
        [4, 6],
        [3, 5],
      ]) {
        if (colsN(build(frags, m, g)) >= 2) {
          merge = m;
          gap = g;
          break;
        }
      }
      mIn.value = merge;
      gIn.value = gap;
      // Spatial-only guess ≈ mid confidence → may ask layout mode.
      captureConfidence = 0.55;
    } else {
      captureConfidence =
        typeof domCapture.confidence === 'number' ? domCapture.confidence : LAYOUT_AUTO_FLOOR;
    }
    showStudio();
    void rebuild();
  };

  const pickRegion = () => {
    if (window.__CH_FROM_BOOKMARK__) {
      modal.style.display = 'none';
      panel.style.display = 'none';
    } else hideStudio();
    const ov = el('div', 'position:fixed;inset:0;pointer-events:auto;cursor:crosshair;background:rgba(0,0,0,.08)');
    const box = el('div', 'position:fixed;border:2px dashed #e00;background:rgba(255,0,0,.1);display:none');
    ov.appendChild(box);
    root.appendChild(ov);
    let s = null;
    const done = () => {
      ov.remove();
      removeEventListener('keydown', esc2);
    };
    const esc2 = (e) => {
      if (e.key !== 'Escape' && e.key !== 'Esc') return;
      done();
      if (window.__CH_FROM_BOOKMARK__) {
        window.__tx?.destroy?.();
        window.__ch_back_to_menu?.();
      }
    };
    addEventListener('keydown', esc2);
    ov.onmousedown = (e) => {
      s = { x: e.clientX + scrollX, y: e.clientY + scrollY };
      box.style.display = 'block';
    };
    ov.onmousemove = (e) => {
      if (!s) return;
      const x1 = Math.min(s.x - scrollX, e.clientX), y1 = Math.min(s.y - scrollY, e.clientY);
      box.style.left = x1 + 'px';
      box.style.top = y1 + 'px';
      box.style.width = Math.abs(e.clientX - (s.x - scrollX)) + 'px';
      box.style.height = Math.abs(e.clientY - (s.y - scrollY)) + 'px';
    };
    ov.onmouseup = (e) => {
      if (!s) return;
      const ex = e.clientX + scrollX, ey = e.clientY + scrollY;
      const r = {
        x1: Math.min(s.x, ex),
        x2: Math.max(s.x, ex),
        y1: Math.min(s.y, ey),
        y2: Math.max(s.y, ey),
      };
      done();
      run(r);
    };
  };

  let scrollPace = 'normal';
  scrollStop = false;
  const scrollNote = el('div', 'font-size:11px;color:var(--ch-muted,#9aa0a6);min-height:1.2em', '');
  const setScrollNote = (t) => {
    scrollNote.textContent = t || '';
  };
  const onScrollEsc = (e) => {
    if (e.key === 'Escape') scrollStop = true;
  };
  const sampleDomIntoBag = (bag) => {
    const snap = tryDomCapture(null);
    if (!snap || !snap.rows || snap.rows.length < 2) return { bag, added: 0 };
    if (!bag) {
      return {
        bag: {
          rows: snap.rows.map((r) => [...r]),
          photos: Array.isArray(snap.photos) ? snap.photos.slice() : [],
          hint: 'Собрали по дороге при прокрутке (ленивая лента)',
        },
        added: snap.rows.length,
      };
    }
    const merged = mergeCaptureRows(bag.rows, snap.rows);
    if (merged.added && capturePrefs.includeImages && Array.isArray(snap.photos)) {
      const photos = bag.photos.slice();
      while (photos.length < merged.rows.length) photos.push(null);
      bag = { rows: merged.rows, photos, hint: bag.hint };
    } else {
      bag = { rows: merged.rows, photos: bag.photos, hint: bag.hint };
    }
    return { bag, added: merged.added };
  };

  const autoScrollThenRun = async () => {
    rememberCaptureScope();
    scrolling = true;
    scrollStop = false;
    const startY = window.scrollY;
    const plan = planSpaWalk(scrollPace, !!window.__CH_EXT__);
    const maxSteps = plan.steps;
    const innerHost =
      plan.preferInnerHost || scrollPace === 'showcase' ? findSpaScrollHost(document) : null;
    const scrollTarget = innerHost || window;
    const hostKind = innerHost ? 'inner' : 'window';
    const startInnerTop = innerHost ? innerHost.scrollTop : 0;
    if (panel._chHold) panel._chHold(true);
    let bag = null;
    let totalAdded = 0;
    let stopState = {
      lastHeight: 0,
      stableHeightHits: 0,
      lastFingerprint: '',
      unchangedFpHits: 0,
      stepsWithoutNewRows: 0,
    };
    addEventListener('keydown', onScrollEsc, true);
    try {
      // First screen before scrolling — SPA lists often drop old nodes later.
      {
        const first = sampleDomIntoBag(bag);
        bag = first.bag;
        totalAdded += first.added;
      }
      for (let i = 0; i < maxSteps; i++) {
        if (scrollStop) break;
        setScrollNote(
          'Прокрутка ' +
            (i + 1) +
            '/' +
            maxSteps +
            (hostKind === 'inner' ? ' (внутри ленты)' : '') +
            (bag ? ' · строк ' + bag.rows.length : '') +
            '… Esc — стоп',
        );
        scrollSpaStep(scrollTarget);
        await new Promise((r) => setTimeout(r, plan.waitMs));
        await waitForDomSettle(plan.quietMs, plan.timeoutMs);
        const sampled = sampleDomIntoBag(bag);
        bag = sampled.bag;
        if (sampled.added) totalAdded += sampled.added;
        const h = scrollHeightOfHost(scrollTarget);
        const fp = spaWalkFingerprint();
        const decided = updateSpaWalkStop(stopState, h, fp, sampled.added);
        stopState = decided.state;
        if (decided.stop) break;
      }
      // Final sample at bottom before scroll restore unloads the list.
      setScrollNote(scrollStop ? 'Остановлено' : 'Снимаю…');
      if (!scrollStop) {
        const last = sampleDomIntoBag(bag);
        bag = last.bag;
        if (last.added) totalAdded += last.added;
      }
      if (bag && bag.rows.length >= 2) {
        if (totalAdded > bag.rows.length) totalAdded = bag.rows.length;
        // Scroll merge already committed — treat as high confidence (no layout ask).
        captureConfidence = LAYOUT_AUTO_FLOOR;
        domCapture = {
          rows: bag.rows,
          photos: bag.photos || [],
          hint:
            (bag.hint || 'Собрали по дороге при прокрутке (ленивая лента)') +
            (hostKind === 'inner' ? ' · внутри ленты' : '') +
            (bag.rows.length ? ' · ' + bag.rows.length + ' строк' : ''),
          confidence: LAYOUT_AUTO_FLOOR,
        };
        frags = collect(null);
        showStudio();
        void rebuild();
        setScrollNote('');
      } else if (!scrollStop) {
        run(null);
      }
    } finally {
      scrolling = false;
      if (panel._chHold) panel._chHold(false);
      removeEventListener('keydown', onScrollEsc, true);
      if (innerHost) {
        try {
          innerHost.scrollTop = startInnerTop;
        } catch {
          /* ignore */
        }
      }
      window.scrollTo(0, startY);
    }
  };

  const panel = el('div', '');
  panel.className = 'ch-panel ch-ui';
  if (window.__CH_CAPTURE__ && window.__CH_CAPTURE__.view === 'table') panel.style.display = 'none';
  const tip = (t) => {
    const n = el('div', '', t);
    n.className = 'ch-panel-tip';
    return n;
  };
  const paceMenu = el('div', 'display:none;flex-direction:column;gap:4px;padding:4px 0', '');
  const paceBtn = (label, title, pace) => {
    const b = btn(label, '', () => {
      scrollPace = pace;
      paceMenu.style.display = 'none';
      void autoScrollThenRun();
    });
    b.title = title;
    return b;
  };
  paceMenu.append(
    paceBtn('Короткий список', 'Несколько экранов вниз. Если строк немного.', 'short'),
    paceBtn('Обычная лента', 'Средняя прокрутка. Подходит чаще всего. Копит строки по дороге.', 'normal'),
    paceBtn('Длинная лента', 'Крутит почти до конца. Копит строки на каждом шаге — удобно для ленивой ленты.', 'long'),
  );
  if (window.__CH_EXT__) {
    const showBtn = paceBtn(
      'Вся витрина (дольше)',
      'С расширением: дольше ждёт подгрузку, крутит и внутреннюю ленту, если она есть. Esc — стоп.',
      'showcase',
    );
    showBtn.setAttribute('data-ch-spa-showcase', '1');
    paceMenu.append(showBtn);
  }
  const titleEl = el('div', '', 'Таблица с экрана');
  titleEl.className = 'ch-panel-title';
  const virtualOnOpen = detectVirtualList(document);
  const starterStatus = el(
    'div',
    '',
    virtualOnOpen
      ? 'Похоже на виртуальную ленту — лучше «Прокрутить и собрать»'
      : capturePrefs.scrollCollect
        ? 'Запомнили прокрутку ленты — можно сразу «Прокрутить и собрать»'
        : 'Выбери, как снять таблицу',
  );
  starterStatus.className = 'ch-panel-status';
  if (virtualOnOpen) starterStatus.setAttribute('data-ch-virtual-warn', '1');
  const actions = el('div', '');
  actions.className = 'ch-panel-actions';
  const prefsRow = el('div', '');
  prefsRow.className = 'ch-panel-row';
  prefsRow.setAttribute('data-ch-capture-prefs', '1');
  const scrubBtn = btn(
    capturePrefs.scrubJunk ? 'Мусор убран' : 'Оставить мусор',
    capturePrefs.scrubJunk ? 'on' : '',
    () => {
      capturePrefs = { ...capturePrefs, scrubJunk: !capturePrefs.scrubJunk };
      saveCapturePrefs(capturePrefs);
      scrubBtn.textContent = capturePrefs.scrubJunk ? 'Мусор убран' : 'Оставить мусор';
      setBtnOn(scrubBtn, capturePrefs.scrubJunk);
    },
  );
  scrubBtn.title = 'Убирает рекламу, виджеты и лишние подписи из ячеек. Нажми ещё раз — оставить как на странице.';
  scrubBtn.style.display = 'none';
  const pricesBtn = btn(
    capturePrefs.pricesAsNumbers ? 'Цены как числа' : 'Цены как текст',
    capturePrefs.pricesAsNumbers ? 'on' : '',
    () => {
      capturePrefs = { ...capturePrefs, pricesAsNumbers: !capturePrefs.pricesAsNumbers };
      saveCapturePrefs(capturePrefs);
      pricesBtn.textContent = capturePrefs.pricesAsNumbers ? 'Цены как числа' : 'Цены как текст';
      setBtnOn(pricesBtn, capturePrefs.pricesAsNumbers);
    },
  );
  pricesBtn.title = 'Убирает пробелы в суммах, чтобы Excel считал их числами. Нажми ещё раз — оставить как на странице.';
  const imagesBtn = btn(
    capturePrefs.includeImages ? 'Картинки вкл' : 'Картинки выкл',
    capturePrefs.includeImages ? 'on' : '',
    () => {
      capturePrefs = { ...capturePrefs, includeImages: !capturePrefs.includeImages };
      saveCapturePrefs(capturePrefs);
      imagesBtn.textContent = capturePrefs.includeImages ? 'Картинки вкл' : 'Картинки выкл';
      setBtnOn(imagesBtn, capturePrefs.includeImages);
    },
  );
  imagesBtn.title =
    'Добавляет столбец «Фото» со ссылкой на картинку товара. Мелкие иконки и пиксели рекламы не берёт.';
  imagesBtn.setAttribute('data-ch-capture-images', '1');
  const scrollPrefBtn = btn(
    scrollCollectToggleLabel(capturePrefs.scrollCollect),
    capturePrefs.scrollCollect ? 'on' : '',
    () => {
      capturePrefs = { ...capturePrefs, scrollCollect: !capturePrefs.scrollCollect };
      saveCapturePrefs(capturePrefs);
      scrollPrefBtn.textContent = scrollCollectToggleLabel(capturePrefs.scrollCollect);
      setBtnOn(scrollPrefBtn, capturePrefs.scrollCollect);
      starterStatus.textContent = capturePrefs.scrollCollect
        ? 'Запомнили прокрутку ленты — ниже «Прокрутить и собрать»'
        : 'Запомнили только видимое — снимем то, что сейчас на экране';
    },
  );
  scrollPrefBtn.title =
    'Тумблер: только то, что сейчас на экране, или крутить ленту и склеивать строки. Выбор запоминается.';
  scrollPrefBtn.setAttribute('data-ch-capture-scroll', '1');
  prefsRow.append(scrubBtn, pricesBtn, imagesBtn, scrollPrefBtn);
  actions.append(
    btn('Область', 'success', pickRegion),
    (() => {
      const vis = btn('Только видимое', 'primary', () => {
        capturePrefs = { ...capturePrefs, scrollCollect: false };
        saveCapturePrefs(capturePrefs);
        scrollPrefBtn.textContent = scrollCollectToggleLabel(false);
        setBtnOn(scrollPrefBtn, false);
        run(viewportCaptureBox(window));
      });
      vis.title = 'Снимаем то, что сейчас в окне браузера, без прокрутки вниз.';
      vis.setAttribute('data-ch-capture-visible', '1');
      return vis;
    })(),
    (() => {
      const whole = btn('Вся страница', 'primary', () => run(null));
      whole.title = 'Страница уже вся загружена. Нет новых строк при прокрутке вниз.';
      return whole;
    })(),
    tip('Нет новых строк при прокрутке вниз.'),
    (() => {
      const scrollBtn = btn('Прокрутить и собрать', 'primary', () => {
        capturePrefs = { ...capturePrefs, scrollCollect: true };
        saveCapturePrefs(capturePrefs);
        scrollPrefBtn.textContent = scrollCollectToggleLabel(true);
        setBtnOn(scrollPrefBtn, true);
        paceMenu.style.display = paceMenu.style.display === 'flex' ? 'none' : 'flex';
      });
      scrollBtn.title =
        'Список подгружается при прокрутке вниз. На каждом шаге снимаем видимые строки и склеиваем без дублей.';
      return scrollBtn;
    })(),
    paceMenu,
    tip('Список растёт, когда крутишь вниз.'),
    tip('Не уверен? Прокрути вниз вручную — если появились новые строки, бери «Прокрутить и собрать»; если ничего нового — «Вся страница».'),
    tip('Esc — закрыть редактор, ещё раз Esc — закрыть инструмент.'),
    scrollNote,
  );
  const footer = el('div', '');
  footer.className = 'ch-panel-footer';
  footer.append(
    btn('В меню', '', () => {
      if (studioApi?.needsExportWarn?.() && !closeArmed) {
        closeArmed = true;
        const msg =
          'Таблицу меняли, Excel ещё не скачан. Нажми «В меню» ещё раз — или сначала скачай файл.';
        if (status?.isConnected) status.textContent = msg;
        else if (starterStatus?.isConnected) starterStatus.textContent = msg;
        setTimeout(() => {
          closeArmed = false;
        }, 5000);
        return;
      }
      scrollStop = true;
      window.__tx.destroy();
      window.__ch_back_to_menu?.();
    }),
    btn('Закрыть', 'danger', () => requestClose()),
  );
  panel.append(titleEl, starterStatus, actions, footer);
  root.appendChild(panel);
  panel.style.transition = 'transform .2s ease';
  panel.style.transform = 'translateX(0)';
  let dockTimer = 0;
  const dockShow = () => {
    clearTimeout(dockTimer);
    panel.style.transform = 'translateX(0)';
  };
  panel.addEventListener('mouseenter', dockShow);
  panel.addEventListener('mouseleave', () => {
    clearTimeout(dockTimer);
    dockTimer = setTimeout(() => {
      if (panel.dataset.chHold === '1' || modal.style.display === 'flex') return;
      panel.style.transform = 'translateX(calc(100% - 36px))';
    }, 2000);
  });
  panel._chHold = (on) => {
    panel.dataset.chHold = on ? '1' : '';
    if (on && panel.getAttribute('data-ch-background-walk') === '1') {
      panel.style.transform = 'translateX(calc(100% - 36px))';
      return;
    }
    if (on) dockShow();
  };
  if (window.__CH_MODE__ === 'showcase' && window.__CH_EXT__) {
    window.__CH_MODE__ = undefined;
    scrollPace = 'showcase';
    panel.setAttribute('data-ch-background-walk', '1');
    starterStatus.textContent =
      'Обход витрины идёт на вкладке. Боковую панель расширения можно закрыть. Esc — стоп.';
    panel.style.transform = 'translateX(calc(100% - 36px))';
    void autoScrollThenRun();
  }

  window.__tx = {
    destroy() {
      removeEventListener('keydown', onToolEsc, true);
      removeEventListener('keydown', onScrollEsc, true);
      unbindStudioVp?.();
      removeEventListener('mousemove', onResizeMove);
      removeEventListener('mouseup', onResizeEnd);
      stopDrag();
      studioApi?.destroy?.();
      root.remove();
      delete window.__tx;
    },
    _test: {
      normalizeRows,
      repairCatalogBody,
      looksLikeId,
      pairLabelValues,
      pinnedDelta,
      applyCaptureModes,
      shapeRecordGrid,
      build,
      tryDomCapture,
      pickBestImageIn,
      attachPhotoColumn,
      isMeaningfulTableImage,
      mergeCaptureRows,
      rowFingerprint,
      findDuplicateRows,
      isHoverChrome,
      insideHoverChrome,
      skipHoverRow,
      isInsidePageNavChrome,
      shouldSkipNavCapture,
      looksLikeSideMenuList,
      isInsidePrintOnly,
      shouldSkipPrintCapture,
      needsLayoutAsk,
      shouldAskLayoutForm,
      LAYOUT_ASK_QUESTION,
      topUpFromPage,
      detectVirtualList,
      VIRTUAL_LIST_MESSAGE,
      detectCaptureScope,
      captureScopeMismatch,
      rememberCaptureScope,
      rowsFromTableWithSpans,
      extractStockColumn,
      dropStickyHeaderDupes,
      mergeVariantContinuations,
      looksLikeVariantToken,
      resolveRelativeDate,
      parsePriceCell,
      normalizeRelativeDates,
      normalizePriceColumns,
      viewportCaptureBox,
      scrollCollectToggleLabel,
    },
  };
  const boot = window.__CH_CAPTURE__;
  if (boot && boot.view === 'table') {
    delete window.__CH_CAPTURE__;
    panel.style.display = 'none';
    if (boot.mode === 'region' && boot.rect) run(boot.rect);
    else if (boot.mode === 'region') pickRegion();
    else run(null);
  }
})();
