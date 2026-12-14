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
(async () => {
  window.__tx?.destroy?.();
  window.__tp?.destroy?.();
  window.__cards?.destroy?.();
  window.__ch_shot?.destroy?.();
  if (!document.getElementById('ch-tokens')) {
    const s = document.createElement('style');
    s.id = 'ch-tokens';
    s.textContent = ":root,.ch-ui{--ch-bg:#171a1f;--ch-surface:#1e232b;--ch-text:#e8eaed;--ch-muted:#9aa0a6;--ch-line:#2a3038;--ch-primary:#3d8bff;--ch-success:#1a7f37;--ch-danger:#a00;--ch-focus:#8ab4f8;--ch-warn:#e6c07b;--ch-radius:10px;--ch-space:8px;--ch-font:system-ui,\"Segoe UI\",sans-serif;--ch-shadow:0 8px 28px rgba(0,0,0,.45)}.ch-panel{position:fixed;right:16px;top:16px;pointer-events:auto;background:var(--ch-bg,#171a1f);color:var(--ch-text,#e8eaed);border:1px solid var(--ch-line,#2a3038);border-radius:var(--ch-radius,10px);padding:12px;box-shadow:var(--ch-shadow,0 8px 28px rgba(0,0,0,.45));display:flex;flex-direction:column;gap:8px;min-width:min(280px,calc(100vw - 32px));max-width:min(340px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:hidden;font:14px/1.4 var(--ch-font,system-ui,sans-serif);z-index:2147483647;box-sizing:border-box}.ch-panel-title{font-weight:600;font-size:14px;line-height:1.3;cursor:move;flex-shrink:0}.ch-panel-status{font-size:13px;color:var(--ch-muted,#9aa0a6);min-height:1.2em;overflow-wrap:anywhere;flex-shrink:0}.ch-panel-actions{display:flex;flex-direction:column;gap:6px;flex-shrink:0;overflow:auto;min-height:0}.ch-panel-footer{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px;flex-shrink:0}.ch-panel-progress{height:8px;border-radius:999px;background:var(--ch-line,#2a3038);overflow:hidden;visibility:hidden;flex-shrink:0}.ch-panel-tip{font-size:11px;color:var(--ch-muted,#9aa0a6);line-height:1.35}.ch-panel-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.ch-panel-wide{min-width:360px;max-width:min(560px,92vw);width:min(560px,92vw);max-height:80vh}.ch-panel-studio{width:min(92vw,960px);height:min(86vh,720px);max-width:calc(100vw - 32px);max-height:calc(100vh - 32px);min-width:min(420px,92vw)}.ch-panel-body{flex:1;overflow:hidden;display:flex;flex-direction:column;min-height:0}.ch-btn{pointer-events:auto;cursor:pointer;border:0;border-radius:8px;padding:8px 12px;color:var(--ch-text,#e8eaed);background:var(--ch-surface,#1e232b);font:600 13px var(--ch-font,system-ui,sans-serif);margin:0;min-height:32px;min-width:32px;box-sizing:border-box;text-align:left}.ch-btn:hover{filter:brightness(1.08)}.ch-btn:active{filter:brightness(0.95)}.ch-btn:disabled,.ch-btn[aria-disabled=\"true\"]{opacity:.45;cursor:not-allowed;filter:none}@keyframes ch-busy-pulse{0%,100%{opacity:1}50%{opacity:.45}}.ch-btn[aria-busy=\"true\"]{cursor:wait;animation:ch-busy-pulse 1s ease-in-out infinite}.ch-btn-primary{background:var(--ch-primary,#3d8bff);color:#fff}.ch-btn-success{background:var(--ch-success,#1a7f37);color:#fff}.ch-btn-danger{background:var(--ch-danger,#a00);color:#fff}.ch-btn-block{display:block;width:100%}.ch-status-ok{color:#3dd68c}.ch-status-err{color:#f07178}.ch-panel,.ch-ui{color-scheme:dark}.ch-panel .ch-btn,.ch-ui .ch-btn{color:#e8eaed !important;background-color:#1e232b !important;-webkit-text-fill-color:#e8eaed;border:1px solid #5c6778}.ch-panel .ch-btn-primary,.ch-ui .ch-btn-primary{color:#fff !important;background-color:#1558c0 !important;-webkit-text-fill-color:#fff;border-color:#1558c0}.ch-panel .ch-btn-success,.ch-ui .ch-btn-success{color:#fff !important;background-color:#146c2e !important;-webkit-text-fill-color:#fff;border-color:#146c2e}.ch-panel .ch-btn-danger,.ch-ui .ch-btn-danger{color:#fff !important;background-color:#9b1c1c !important;-webkit-text-fill-color:#fff;border-color:#9b1c1c}";
    (document.head || document.documentElement).appendChild(s);
  }

  const base =
    window.__CH_BASE__ ||
    (document.currentScript && document.currentScript.src
      ? document.currentScript.src.replace(/[^/]*$/, '')
      : new URL('tools/', location.href).href);

  const vendorCandidates = [
    new URL('../vendor/html2canvas.min.js', base).href,
    new URL('vendor/html2canvas.min.js', base).href,
    new URL('../vendor/html2canvas.min.js', location.href).href,
  ];
  if (window.__CH_EXT_VENDOR__) {
    try {
      vendorCandidates.unshift(new URL('html2canvas.min.js', window.__CH_EXT_VENDOR__).href);
    } catch {
      /* ignore */
    }
  }

  const root = document.createElement('div');
  root.setAttribute('data-ch-shot', '1');
  root.style.cssText =
    'position:fixed;inset:0;pointer-events:none;z-index:2147483647;font:14px/1.4 system-ui,sans-serif';
  document.documentElement.appendChild(root);

  const el = (tag, css, text, on) => {
    const e = document.createElement(tag);
    if (css) e.style.cssText = css;
    if (text != null) e.textContent = text;
    if (on) e.onclick = on;
    return e;
  };

  const panel = el('div', '');
  panel.className = 'ch-panel ch-ui';
  const title = el('div', '', 'Снимок экрана');
  title.className = 'ch-panel-title';
  const status = el('div', '', 'Выбери режим');
  status.className = 'ch-panel-status';
  const mkBtn = (label, kind, onClick) => {
    const b = el('button', '', label, onClick);
    b.type = 'button';
    b.className =
      kind === 'primary' ? 'ch-btn ch-btn-primary ch-btn-block' : kind === 'danger' ? 'ch-btn ch-btn-danger' : 'ch-btn';
    return b;
  };

  const setStatus = (msg, kind) => {
    status.textContent = msg;
    status.classList.remove('ch-status-ok', 'ch-status-err');
    if (kind === 'err') status.classList.add('ch-status-err');
    else if (kind === 'ok') status.classList.add('ch-status-ok');
  };

  let scrolling = false;
  const isEscKey = (e) => e.key === 'Escape' || e.key === 'Esc' || e.code === 'Escape';
  const onToolEsc = (e) => {
    if (!isEscKey(e)) return;
    if (root.querySelector('[style*="crosshair"]')) return;
    e.preventDefault();
    e.stopPropagation();
    if (scrolling) {
      scrollStop = true;
      setStatus('Останавливаю прокрутку…');
      return;
    }
    scrollStop = true;
    destroy();
  };
  addEventListener('keydown', onToolEsc, true);

  const destroy = () => {
    removeEventListener('keydown', onToolEsc, true);
    removeEventListener('keydown', onScrollEsc, true);
    unbindVp?.();
    removeEventListener('mousemove', onDragMove);
    removeEventListener('mouseup', onDragEnd);
    removeEventListener('mousemove', onResizeMove);
    removeEventListener('mouseup', onResizeEnd);
    root.remove();
    delete window.__ch_shot;
  };

  const isOurUi = (node) => {
    if (!node || !node.closest) return false;
    return !!(
      node.closest('[data-ch-shot]') ||
      node.closest('[data-ch]') ||
      node.closest('[data-tx]') ||
      node.closest('[data-tp]') ||
      node.closest('[data-cards]') ||
      node.closest('[data-pt]')
    );
  };

  const loadHtml2Canvas = async () => {
    if (typeof window.html2canvas === 'function') return window.html2canvas;
    let lastErr = null;
    for (const src of vendorCandidates) {
      try {
        await new Promise((resolve, reject) => {
          const s = document.createElement('script');
          s.src = src;
          s.onload = resolve;
          s.onerror = () => reject(new Error('load failed: ' + src));
          document.head.appendChild(s);
        });
        if (typeof window.html2canvas === 'function') return window.html2canvas;
      } catch (e) {
        lastErr = e;
      }
    }
    throw lastErr || new Error('Не удалось загрузить библиотеку скриншота');
  };

  const pickScale = (w, h) => {
    const maxPixels = 24_000_000;
    const area = Math.max(1, w * h);
    const byMem = Math.sqrt(maxPixels / area);
    const dpr = Math.max(2, window.devicePixelRatio || 1);
    return Math.max(1, Math.min(3, dpr, byMem));
  };

  const downloadCanvas = (canvas, name) =>
    new Promise((resolve, reject) => {
      if (!canvas || canvas.width < 2 || canvas.height < 2) {
        reject(new Error('Пустой снимок — попробуй ещё раз'));
        return;
      }
      try {
        canvas.toBlob((blob) => {
          if (!blob || blob.size < 80) {
            reject(new Error('Снимок пустой (белый). Обнови страницу и попробуй снова'));
            return;
          }
          const link = document.createElement('a');
          link.href = URL.createObjectURL(blob);
          link.download = name;
          document.body.appendChild(link);
          link.click();
          link.remove();
          URL.revokeObjectURL(link.href);
          resolve();
        }, 'image/png');
      } catch (err) {
        reject(new Error('Страница не отдаёт картинку целиком. Обнови её и нажми снимок ещё раз.'));
      }
    });

  const downloadDataUrl = (dataUrl, name) => {
    if (!dataUrl || !String(dataUrl).startsWith('data:image/')) {
      return Promise.reject(new Error('Пустой снимок вкладки'));
    }
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    return Promise.resolve();
  };

  /** §2.3: sharper capture via extension (chrome.tabs.captureVisibleTab). */
  const requestExtVisiblePng = () =>
    new Promise((resolve, reject) => {
      if (!window.__CH_EXT__) {
        reject(new Error('Нет расширения'));
        return;
      }
      const id = 'ch-shot-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
      const onMsg = (event) => {
        if (event.source !== window) return;
        const data = event.data;
        if (!data || data.type !== 'ch-ext-capture-visible-result' || data.id !== id) return;
        removeEventListener('message', onMsg);
        if (data.ok && data.dataUrl) resolve(String(data.dataUrl));
        else reject(new Error(data.error || 'Снимок вкладки не вышел'));
      };
      addEventListener('message', onMsg);
      window.postMessage({ type: 'ch-ext-capture-visible', id }, '*');
      setTimeout(() => {
        removeEventListener('message', onMsg);
        reject(new Error('Снимок вкладки не ответил вовремя'));
      }, 8000);
    });

  const cropDataUrlToCanvas = (dataUrl, box) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const viewW = window.innerWidth || img.naturalWidth;
        const viewH = window.innerHeight || img.naturalHeight;
        const scaleX = img.naturalWidth / Math.max(1, viewW);
        const scaleY = img.naturalHeight / Math.max(1, viewH);
        const sx = Math.max(0, Math.round(box.x * scaleX));
        const sy = Math.max(0, Math.round(box.y * scaleY));
        const sw = Math.max(1, Math.min(img.naturalWidth - sx, Math.round(box.w * scaleX)));
        const sh = Math.max(1, Math.min(img.naturalHeight - sy, Math.round(box.h * scaleY)));
        const canvas = document.createElement('canvas');
        canvas.width = sw;
        canvas.height = sh;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Не удалось обрезать снимок'));
          return;
        }
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        resolve(canvas);
      };
      img.onerror = () => reject(new Error('Снимок вкладки не открылся'));
      img.src = dataUrl;
    });

  const captureVisibleExt = async () => {
    setStatus('Снимаю видимое окно (через расширение)…');
    await withUiHidden(async () => {
      const dataUrl = await requestExtVisiblePng();
      await downloadDataUrl(dataUrl, 'screenshot-visible-' + Date.now() + '.png');
    });
    setStatus('Скачано: видимое окно (чёткий снимок)', 'ok');
  };

  const captureRegionExt = async (clientBox) => {
    setStatus('Снимаю область (через расширение)…');
    await withUiHidden(async () => {
      const dataUrl = await requestExtVisiblePng();
      const canvas = await cropDataUrlToCanvas(dataUrl, clientBox);
      await downloadCanvas(canvas, 'screenshot-area-' + Date.now() + '.png');
    });
    setStatus('Скачано: выделенная область', 'ok');
  };

  const withUiHidden = async (fn) => {
    const prev = panel.style.display;
    panel.style.display = 'none';
    // let browser paint without our panel
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    try {
      return await fn();
    } finally {
      panel.style.display = prev || 'flex';
    }
  };

  const captureOptions = (extra) => {
    const w = extra.width;
    const h = extra.height;
    return {
      scale: pickScale(w, h),
      useCORS: true,
      allowTaint: false,
      backgroundColor: '#ffffff',
      logging: false,
      imageTimeout: 20000,
      removeContainer: true,
      foreignObjectRendering: false,
      ignoreElements: (node) => isOurUi(node),
      onclone: (doc) => {
        try {
          doc.documentElement.style.setProperty('color-scheme', 'light');
          doc.body.style.setProperty('color-scheme', 'light');
          doc.querySelectorAll('[data-ch-shot],[data-ch],[data-tx],[data-tp],[data-pt]').forEach((n) => {
            n.style.setProperty('display', 'none', 'important');
          });
        } catch (_) {}
      },
      ...extra,
    };
  };

  const runCapture = async (target, opts) => {
    const h2c = await loadHtml2Canvas();
    let canvas;
    try {
      canvas = await h2c(target, opts);
    } catch (e1) {
      // fallback: body without exotic opts
      canvas = await h2c(document.body, {
        ...opts,
        x: undefined,
        y: undefined,
        scrollX: 0,
        scrollY: 0,
      });
    }
    return canvas;
  };

  const captureFullPage = async () => {
    setStatus('Снимаю всю страницу…');
    await withUiHidden(async () => {
      const w = Math.max(
        document.documentElement.scrollWidth,
        document.body.scrollWidth,
        document.documentElement.clientWidth,
      );
      const h = Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight,
        document.documentElement.clientHeight,
      );
      const canvas = await runCapture(document.documentElement, captureOptions({
        width: w,
        height: h,
        windowWidth: w,
        windowHeight: h,
        x: 0,
        y: 0,
        scrollX: 0,
        scrollY: 0,
      }));
      await downloadCanvas(canvas, 'screenshot-full-' + Date.now() + '.png');
    });
    setStatus('Скачано: вся страница', 'ok');
  };

  const captureRegion = async (region) => {
    setStatus('Снимаю область…');
    await withUiHidden(async () => {
      const canvas = await runCapture(document.documentElement, captureOptions({
        width: region.w,
        height: region.h,
        windowWidth: Math.max(document.documentElement.scrollWidth, region.x + region.w),
        windowHeight: Math.max(document.documentElement.scrollHeight, region.y + region.h),
        x: region.x,
        y: region.y,
        scrollX: 0,
        scrollY: 0,
      }));
      await downloadCanvas(canvas, 'screenshot-area-' + Date.now() + '.png');
    });
    setStatus('Скачано: выделенная область', 'ok');
  };

  const pickRegion = () => {
    setStatus('Выдели область мышью. Esc — отмена');
    panel.style.display = 'none';
    const ov = el(
      'div',
      'position:fixed;inset:0;pointer-events:auto;cursor:crosshair;background:rgba(0,0,0,.18);z-index:2147483647',
    );
    ov.setAttribute('data-ch-shot', '1');
    const box = el(
      'div',
      'position:fixed;border:2px dashed var(--ch-primary,#3d8bff);background:rgba(61,139,255,.15);display:none',
    );
    ov.appendChild(box);
    root.appendChild(ov);
    let start = null;

    const cleanup = () => {
      ov.remove();
      removeEventListener('keydown', onKey);
      panel.style.display = 'flex';
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        cleanup();
        setStatus('Отменено');
      }
    };
    addEventListener('keydown', onKey);

    ov.onmousedown = (e) => {
      start = { x: e.clientX, y: e.clientY };
      box.style.display = 'block';
      box.style.left = start.x + 'px';
      box.style.top = start.y + 'px';
      box.style.width = '0px';
      box.style.height = '0px';
    };
    ov.onmousemove = (e) => {
      if (!start) return;
      const x1 = Math.min(start.x, e.clientX);
      const y1 = Math.min(start.y, e.clientY);
      box.style.left = x1 + 'px';
      box.style.top = y1 + 'px';
      box.style.width = Math.abs(e.clientX - start.x) + 'px';
      box.style.height = Math.abs(e.clientY - start.y) + 'px';
    };
    ov.onmouseup = async (e) => {
      if (!start) return;
      const x1 = Math.min(start.x, e.clientX);
      const y1 = Math.min(start.y, e.clientY);
      const w = Math.abs(e.clientX - start.x);
      const h = Math.abs(e.clientY - start.y);
      cleanup();
      if (w < 4 || h < 4) {
        setStatus('Область слишком маленькая', 'err');
        return;
      }
      try {
        if (window.__CH_EXT__) {
          await captureRegionExt({ x: x1, y: y1, w, h });
        } else {
          await captureRegion({
            x: x1 + window.scrollX,
            y: y1 + window.scrollY,
            w,
            h,
          });
        }
      } catch (err) {
        setStatus(err.message || String(err), 'err');
      }
    };
  };

  const runSafe = async (fn) => {
    try {
      await fn();
    } catch (err) {
      setStatus(err.message || String(err), 'err');
    }
  };

  let scrollPace = 'normal';
  let scrollStop = false;
  const onScrollEsc = (e) => {
    if (e.key === 'Escape') {
      scrollStop = true;
      setStatus('Останавливаю прокрутку…');
    }
  };
  const autoScrollThenCapture = async () => {
    scrolling = true;
    scrollStop = false;
    const startY = window.scrollY;
    const pace = scrollPace === 'short' ? { steps: 12, wait: 280 } : scrollPace === 'long' ? { steps: 120, wait: 350 } : { steps: 40, wait: 450 };
    const maxSteps = pace.steps;
    if (panel._chHold) panel._chHold(true);
    setStatus('Прокрутка 0/' + maxSteps + '… Esc — стоп, «Закрыть» — выход');
    addEventListener('keydown', onScrollEsc, true);
    let lastH = 0;
    let stable = 0;
    try {
      for (let i = 0; i < maxSteps; i++) {
        if (scrollStop) break;
        window.scrollTo(0, document.documentElement.scrollHeight);
        setStatus('Прокрутка ' + (i + 1) + '/' + maxSteps + '… Esc — стоп');
        await new Promise((r) => setTimeout(r, pace.wait));
        const h = document.documentElement.scrollHeight;
        if (h <= lastH + 2) {
          stable++;
          if (stable >= 3) break;
        } else stable = 0;
        lastH = h;
      }
      if (!scrollStop) await captureFullPage();
      else setStatus('Прокрутка остановлена', 'ok');
    } finally {
      scrolling = false;
      if (panel._chHold) panel._chHold(false);
      removeEventListener('keydown', onScrollEsc, true);
      window.scrollTo(0, startY);
    }
  };

  const tip = (text) => {
    const n = el('div', '', text);
    n.className = 'ch-panel-tip';
    return n;
  };
  const paceMenu = el('div', 'display:none;flex-direction:column;gap:4px', '');
  const paceBtn = (label, title, pace) => {
    const b = mkBtn(label, '', () => {
      scrollPace = pace;
      paceMenu.style.display = 'none';
      void runSafe(autoScrollThenCapture);
    });
    b.title = title;
    return b;
  };
  paceMenu.append(
    paceBtn('Короткий список', 'Несколько экранов вниз. Если строк немного.', 'short'),
    paceBtn('Обычная лента', 'Средняя прокрутка. Подходит чаще всего.', 'normal'),
    paceBtn('Длинная лента', 'Крутит почти до конца. Если строки появляются долго.', 'long'),
  );

  let drag = false;
  let sx = 0;
  let sy = 0;
  let ox = 0;
  let oy = 0;
  title.addEventListener('mousedown', (event) => {
    drag = true;
    const rect = panel.getBoundingClientRect();
    sx = event.clientX;
    sy = event.clientY;
    ox = rect.left;
    oy = rect.top;
  });
  const onDragMove = (event) => {
    if (!drag) return;
    panel.style.left = ox + event.clientX - sx + 'px';
    panel.style.top = oy + event.clientY - sy + 'px';
    panel.style.right = 'auto';
  };
  const G = window.__ch_panelGeom;
  const panelLimits = { minW: 280, minH: 220 };
  const clampSize = (w, h) => G.clampSize(w, h, panelLimits);
  const applyClamp = () => G.applyTo(panel, panelLimits, { width: 300, height: 240, clearMaxHeight: true });
  const onDragEnd = () => {
      if (!drag) return;
      drag = false;
      applyClamp();
      saveGeom(panel);
    };
  const unbindVp = G.bindViewport(applyClamp);
  addEventListener('mousemove', onDragMove);
  addEventListener('mouseup', onDragEnd);

  const GEOM_KEY = 'ch-panel-geom:shot';
    const LEGACY_SIZE_KEY = 'ch-panel-size:shot:' + location.host;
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
  try {
      const saved = loadGeom();
      if (saved && saved.width && saved.height) {
        const s = clampSize(+saved.width, +saved.height);
        panel.style.width = s.width + 'px';
        panel.style.height = s.height + 'px';
        panel.style.maxHeight = 'none';
      }
      if (saved && Number.isFinite(+saved.left) && Number.isFinite(+saved.top)) {
        const s = clampSize(+saved.width || 300, +saved.height || 240);
        const p = G.clampPosition(+saved.left, +saved.top, s.width, s.height);
        panel.style.left = p.left + 'px';
        panel.style.top = p.top + 'px';
        panel.style.right = 'auto';
      }
    } catch {
      /* ignore */
    }
  applyClamp();
  const grip = el(
    'div',
    'position:absolute;right:0;bottom:0;width:16px;height:16px;cursor:se-resize;z-index:3;' +
      'background:linear-gradient(135deg,transparent 55%,var(--ch-muted,#9aa0a6) 55%);border-radius:0 0 10px 0;opacity:.75',
  );
  grip.setAttribute('data-ch-resize', '1');
  grip.title = 'Потяни за угол — изменить размер окна';
  let resizing = false;
  let rw = 0;
  let rh = 0;
  let rx = 0;
  let ry = 0;
  grip.addEventListener('mousedown', (event) => {
    event.preventDefault();
    event.stopPropagation();
    resizing = true;
    const rect = panel.getBoundingClientRect();
    rw = rect.width;
    rh = rect.height;
    rx = event.clientX;
    ry = event.clientY;
  });
  const onResizeMove = (event) => {
    if (!resizing) return;
    const next = clampSize(rw + event.clientX - rx, rh + event.clientY - ry);
    panel.style.width = next.width + 'px';
    panel.style.height = next.height + 'px';
    panel.style.maxWidth = 'none';
    panel.style.maxHeight = 'none';
  };
  const onResizeEnd = () => {
    if (!resizing) return;
    resizing = false;
    try {
        saveGeom(panel);
      } catch {
        /* ignore */
      }
  };
  addEventListener('mousemove', onResizeMove);
  addEventListener('mouseup', onResizeEnd);

  const actions = el('div', '');
  actions.className = 'ch-panel-actions';
  actions.append(
    (() => {
      const whole = mkBtn('Вся страница', 'primary', () => runSafe(captureFullPage));
      whole.title = 'Страница уже вся загружена. Нет новых строк при прокрутке вниз.';
      return whole;
    })(),
    tip('Если прокрутка вниз не добавляет новых строк — этот режим.'),
    mkBtn('Список подгружается при прокрутке', 'primary', () => {
      paceMenu.style.display = paceMenu.style.display === 'flex' ? 'none' : 'flex';
    }),
    paceMenu,
    tip('Если при ручной прокрутке появляются новые строки — этот режим.'),
    (() => {
      const n = el('div', '', 'Не уверен? Прокрути вниз вручную и посмотри, растёт ли список.');
      n.className = 'ch-panel-tip';
      return n;
    })(),
    ...(window.__CH_EXT__
      ? [
          (() => {
            const vis = mkBtn('Видимое окно (чётче)', 'primary', () => runSafe(captureVisibleExt));
            vis.title =
              'Снимок того, что сейчас на экране, через браузер — обычно резче, чем «вся страница». Только с расширением.';
            vis.setAttribute('data-ch-shot-ext', '1');
            return vis;
          })(),
          tip('С расширением: видимое окно и область — через снимок вкладки браузера.'),
        ]
      : []),
    mkBtn('Выделить область', 'primary', () => pickRegion()),
  );
  const footer = el('div', '');
  footer.className = 'ch-panel-footer';
  footer.append(
    mkBtn('В меню', '', () => {
      scrollStop = true;
      destroy();
      window.__ch_back_to_menu?.();
    }),
    (() => {
      const close = mkBtn('Закрыть', 'danger', () => {
        scrollStop = true;
        destroy();
      });
      return close;
    })(),
  );
  panel.append(title, status, actions, footer, grip);
  root.appendChild(panel);

  const firstTip = (() => {
    const key = 'ch-first-tip:screenshot';
    try {
      if (localStorage.getItem(key)) return null;
      localStorage.setItem(key, '1');
    } catch {
      if (window.__ch_tip_shot) return null;
      window.__ch_tip_shot = 1;
    }
    return 'Выбери режим: вся страница, прокрутка или область. Esc — стоп прокрутки, ещё раз — закрыть.';
  })();
  if (firstTip) setStatus(firstTip);

  const quietShot = window.__CH_SHOT_QUIET__ === true;
  delete window.__CH_SHOT_QUIET__;
  const shootNow = quietShot || window.__CH_SHOT_NOW__ === 'full' || window.__CH_MODE__ === 'shot-full';
  delete window.__CH_SHOT_NOW__;
  if (window.__CH_MODE__ === 'shot-full') window.__CH_MODE__ = undefined;
  if (shootNow) {
    panel.style.display = 'none';
    void (async () => {
      const done = window.__CH_SHOT_ON_DONE__;
      delete window.__CH_SHOT_ON_DONE__;
      try {
        await captureFullPage();
        if (done) done(true, 'Скачано');
        destroy();
      } catch (err) {
        const message = (err && err.message) || 'Снимок не скачался';
        if (done) {
          done(false, message);
          destroy();
        } else {
          panel.style.display = 'flex';
          setStatus(message, 'err');
        }
      }
    })();
  }

  window.__ch_shot = { destroy };
})();
