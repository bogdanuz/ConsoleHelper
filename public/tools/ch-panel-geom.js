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