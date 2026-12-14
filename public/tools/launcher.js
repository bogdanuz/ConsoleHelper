(async () => {
  const CH_VERSION = window.__CH_VERSION__ || '0.36.0';
  delete window.__CH_CAPTURE__;
  delete window.__CH_FROM_BOOKMARK__;
  const HOTKEY_CODE = 'KeyH';
  const mode = window.__CH_MODE__ || 'open';
  window.__CH_MODE__ = undefined;
  let openSeq = 0;

  /** True if remote SemVer is greater than local (major.minor.patch). */
  function chIsNewer(remote, local) {
    const parts = (v) =>
      String(v || '')
        .replace(/^v/i, '')
        .split(/[.+-]/)
        .map((x) => parseInt(x, 10) || 0);
    const a = parts(remote);
    const b = parts(local);
    const n = Math.max(a.length, b.length);
    for (let i = 0; i < n; i++) {
      const x = a[i] || 0;
      const y = b[i] || 0;
      if (x > y) return true;
      if (x < y) return false;
    }
    return false;
  }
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

  window.__CH_BASE__ = base;

  const toolsUrlCandidates = [
    new URL('../tools.json', base).href,
    new URL('tools.json', base).href,
    new URL('tools.json', location.href).href,
  ];

  async function loadTools() {
    if (window.__CH_BUNDLE__?.tools?.length) return window.__CH_BUNDLE__.tools;
    for (const u of toolsUrlCandidates) {
      try {
        const res = await fetch(u + (u.includes('?') ? '&' : '?') + Date.now());
        if (res.ok) return await res.json();
      } catch (_) {}
    }
    return [];
  }

  function runEmbedded(file) {
    const name = String(file).replace(/^tools\//, '');
    const code = window.__CH_BUNDLE__?.sources?.[name];
    if (!code) return false;
    (0, eval)(code);
    return true;
  }

  function toast(msg) {
    window.__ch_toast?.remove();
    const t = document.createElement('div');
    t.setAttribute('data-ch', 'toast');
    t.textContent = msg;
    t.style.cssText =
      'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:2147483647;' +
      'background:var(--ch-bg,#171a1f);color:var(--ch-text,#e8eaed);border:1px solid var(--ch-line,#2a3038);border-radius:8px;padding:10px 14px;' +
      'font:13px/1.4 system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.45);max-width:90vw';
    window.__ch_toast = t;
    document.documentElement.appendChild(t);
    setTimeout(() => t.remove(), 4500);
  }

  /** Tools call this from «В меню» after destroy(); re-opens the tool list. */
  window.__ch_back_to_menu = () => {
    if (window.__CH_BUNDLE__?.sources?.['launcher.js']) {
      (0, eval)(window.__CH_BUNDLE__.sources['launcher.js']);
      return;
    }
    const url = new URL('launcher.js', base).href + '?' + Date.now();
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      })
      .then((code) => {
        (0, eval)(code);
      })
      .catch((err) => {
        toast('Меню не открылось' + (err && err.message ? ': ' + err.message : ''));
      });
  };

  function showBlocked(message) {
    document.getElementById('__ch_fetch_fail')?.remove();
    const card = document.createElement('div');
    card.id = '__ch_fetch_fail';
    card.setAttribute('data-ch-fetch-fail', '1');
    card.style.cssText =
      'position:fixed;right:16px;bottom:16px;z-index:2147483647;width:320px;background:var(--ch-bg,#171a1f);color:var(--ch-text,#e8eaed);' +
      'border:1px solid var(--ch-line,#2a3038);border-radius:10px;padding:12px;box-shadow:0 8px 28px rgba(0,0,0,.45);' +
      'font:13px/1.4 system-ui,sans-serif;display:flex;flex-direction:column;gap:8px';
    const title = document.createElement('div');
    title.style.fontWeight = '600';
    title.textContent = 'Меню не загрузилось';
    const line = document.createElement('div');
    line.style.color = 'var(--ch-muted,#9aa0a6)';
    line.textContent = 'Сайт запретил загрузку меню' + (message ? ' (' + message + ')' : '') + '.';
    const shot = document.createElement('div');
    shot.style.color = 'var(--ch-muted,#9aa0a6)';
    shot.textContent = 'Скриншот из полной закладки не откроется. Для него нужна обычная закладка.';
    const status = document.createElement('div');
    status.style.color = 'var(--ch-muted,#9aa0a6)';
    const copy = document.createElement('button');
    copy.type = 'button';
    copy.textContent = 'Скопировать полную закладку';
    copy.className = 'ch-btn ch-btn-primary';
    copy.onclick = async () => {
      try {
        const url = new URL('../fat-bookmarklet.txt', base).href;
        const res = await fetch(url);
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const text = (await res.text()).trim();
        if (!text.startsWith('javascript:')) throw new Error('пустой ответ');
        await navigator.clipboard.writeText(text);
        status.textContent = 'Скопировано. Сделай закладку и вставь эту команду в адрес.';
      } catch {
        status.textContent =
          'Не скопировалось. Открой сайт ConsoleHelper и нажми «Скопировать полную закладку».';
      }
    };
    const close = document.createElement('button');
    close.type = 'button';
    close.textContent = 'Закрыть';
    close.className = 'ch-btn ch-btn-danger';
    close.onclick = () => card.remove();
    card.append(title, line, shot, copy, status, close);
    document.documentElement.appendChild(card);
  }

  async function openMenu() {
    const seq = ++openSeq;
    // Already open: focus search instead of stacking a second panel mid-load.
    if (window.__ch_menu?.isConnected) {
      const existing =
        window.__ch_menu.querySelector('input') ||
        window.__ch_menu.querySelector('[data-ch-capture="page"]') ||
        window.__ch_menu.querySelector('button:not([disabled])');
      if (existing) {
        existing.focus();
        return;
      }
    }
    window.__ch_menu_cleanup?.();
    window.__ch_menu?.remove();

    const tools = await loadTools();
    if (seq !== openSeq) return;
    if (!tools.length) {
      showBlocked('список инструментов не пришёл');
      return;
    }

    const box = document.createElement('div');
    box.setAttribute('data-ch', '1');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'ConsoleHelper');
    box.className = 'ch-panel ch-ui';
    const bookmarkMenu = !window.__CH_EXT__;
    box.style.width = '340px';
    box.style.maxHeight = bookmarkMenu ? 'none' : '80vh';
    if (bookmarkMenu) box.style.height = 'auto';
    window.__ch_menu = box;

    const tip = document.createElement('div');
    tip.className = 'ch-panel-title';
    tip.style.fontWeight = '400';
    tip.style.fontSize = '12px';
    tip.style.color = 'var(--ch-muted,#9aa0a6)';
    tip.textContent = window.__CH_EXT__
      ? 'Уже из расширения · Alt+Shift+H · Esc — закрыть. Закладку на этой вкладке можно не жать.'
      : window.__CH_BUNDLE__
        ? 'Меню уже внутри закладки. После обновления сайта скопируй её снова. Alt+Shift+H · Esc — закрыть'
        : 'Alt+Shift+H · Esc — закрыть';

    const q = document.createElement('input');
    q.type = 'search';
    q.placeholder = 'Поиск…';
    q.setAttribute('aria-label', 'Поиск инструментов');
    q.autocomplete = 'off';
    q.style.cssText =
      'width:100%;box-sizing:border-box;padding:8px 10px;margin-bottom:8px;border:1px solid var(--ch-line,#2a3038);' +
      'border-radius:6px;background:#0e0f12;color:var(--ch-text,#e8eaed);outline:none';
    const list = document.createElement('div');
    list.style.cssText = bookmarkMenu
      ? 'display:flex;flex-direction:column;gap:6px;flex-shrink:0'
      : 'overflow:auto;flex:1;min-height:0';

    const toolUrl = (file) => {
      const name = String(file).replace(/^tools\//, '');
      return new URL(name, base).href;
    };

    const menuFocusables = () =>
      [...box.querySelectorAll('input:not([disabled]), button:not([disabled]), a[href]')].filter(
        (el) => el.isConnected && typeof el.focus === 'function',
      );

    const onDocKey = (e) => {
      const esc = e.key === 'Escape' || e.key === 'Esc' || e.code === 'Escape';
      if (esc) {
        e.preventDefault();
        e.stopPropagation();
        closeMenu();
        return;
      }
      if (e.key !== 'Tab' || !box.isConnected) return;
      const focusables = menuFocusables();
      if (!focusables.length) return;
      const active = document.activeElement;
      if (!box.contains(active)) {
        e.preventDefault();
        e.stopPropagation();
        focusables[0].focus();
        return;
      }
      const i = focusables.indexOf(active);
      if (i < 0) return;
      if (e.shiftKey) {
        if (i === 0) {
          e.preventDefault();
          e.stopPropagation();
          focusables[focusables.length - 1].focus();
        }
      } else if (i === focusables.length - 1) {
        e.preventDefault();
        e.stopPropagation();
        focusables[0].focus();
      }
    };
    document.addEventListener('keydown', onDocKey, true);
    // closeMenu / cleanup filled after drag+resize listeners exist
    let closeMenu = () => {
      box.remove();
      document.removeEventListener('keydown', onDocKey, true);
      if (window.__ch_menu === box) window.__ch_menu = undefined;
      window.__ch_menu_cleanup = undefined;
    };
    window.__ch_menu_cleanup = () => {
      document.removeEventListener('keydown', onDocKey, true);
      window.__ch_menu_cleanup = undefined;
    };

    const run = async (t, opts) => {
      if (!(opts && opts.keepMenu)) closeMenu();
      try {
        if (runEmbedded(t.file)) return;
        const res = await fetch(toolUrl(t.file) + '?' + Date.now());
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const code = await res.text();
        (0, eval)(code);
      } catch (e) {
        const done = window.__CH_SHOT_ON_DONE__;
        if (done) {
          delete window.__CH_SHOT_ON_DONE__;
          done(false, 'Снимок не открылся. Нажми ещё раз.');
        }
        if (!window.__tx && !window.__ch_textdoc && !window.__tp) {
          delete window.__CH_CAPTURE__;
          delete window.__CH_FROM_BOOKMARK__;
        }
        showBlocked(e && e.message ? e.message : '');
      }
    };

    const countReadyTables = () => {
      let n = 0;
      document.querySelectorAll('table').forEach((table) => {
        if (table.closest('[data-ch], [data-tp], nav, aside, [role="navigation"], [role="menu"]')) return;
        const rows = table.rows ? table.rows.length : 0;
        if (rows < 2) return;
        let cols = 0;
        for (let i = 0; i < table.rows.length; i++) cols = Math.max(cols, table.rows[i].cells.length);
        if (cols < 2) return;
        let rect = null;
        try {
          rect = table.getBoundingClientRect();
        } catch {
          rect = null;
        }
        if (!rect || rect.width < 2 || rect.height < 2) return;
        n += 1;
      });
      return n;
    };

    const renderBookmark = () => {
      const count = countReadyTables();
      const make = (label, hint, primary, onClick, disabled) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = primary ? 'ch-btn ch-btn-block ch-btn-primary' : 'ch-btn ch-btn-block';
        b.textContent = label;
        b.title = hint;
        b.style.margin = '0';
        b.disabled = !!disabled;
        if (disabled) b.setAttribute('aria-disabled', 'true');
        b.onclick = (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          if (b.disabled) return;
          onClick();
        };
        return b;
      };
      const openEditor = (capture) => {
        window.__CH_FROM_BOOKMARK__ = true;
        window.__CH_CAPTURE__ = capture;
        delete window.__CH_DOCS_ONLY__;
        void run({ id: 'text-to-table', file: 'tools/text-to-table.js', name: 'Таблица' });
      };
      const regionBtn = make(
        'Выбрать область',
        'Обвести мышкой кусок страницы. Дальше редактор таблицы: столбцы, правки и скачивание.',
        false,
        () => openEditor({ mode: 'region', view: 'table' }),
        false,
      );
      regionBtn.setAttribute('data-ch-capture', 'region');
      const pageBtn = make(
        'Вся страница',
        'Открыть всю страницу в редакторе таблицы. Потом можно скачать Excel, Word, PDF, Markdown или CSV.',
        true,
        () => openEditor({ mode: 'page', view: 'table' }),
        false,
      );
      pageBtn.setAttribute('data-ch-capture', 'page');
      const tablesBtn = make(
        'Готовые таблицы · ' + count,
        count
          ? 'На странице готовых таблиц: ' + count + '. Открыть список.'
          : 'На странице нет готовой таблицы — кнопка выключена.',
        false,
        () => {
          window.__CH_FROM_BOOKMARK__ = true;
          delete window.__CH_DOCS_ONLY__;
          void run({ id: 'dom-tables', file: 'tools/dom-tables.js', name: 'Готовые таблицы' });
        },
        count === 0,
      );
      tablesBtn.setAttribute('data-ch-ready-tables', String(count));
      const shotNote = document.createElement('div');
      shotNote.className = 'ch-panel-status';
      shotNote.setAttribute('data-ch-shot-note', '1');
      shotNote.textContent = '';
      const shotBtn = make(
        'Снимок страницы',
        'Сразу скачать картинку всей страницы, максимально чётко. Меню останется на месте.',
        false,
        () => {
          if (shotBtn.getAttribute('aria-busy') === 'true') return;
          delete window.__CH_DOCS_ONLY__;
          shotBtn.setAttribute('aria-busy', 'true');
          shotBtn.textContent = 'Скачиваю…';
          shotNote.textContent = 'Скачиваю снимок страницы…';
          window.__CH_SHOT_QUIET__ = true;
          window.__CH_SHOT_ON_DONE__ = (ok, message) => {
            shotBtn.removeAttribute('aria-busy');
            if (ok) {
              shotBtn.textContent = 'Скачать ещё раз';
              shotBtn.title = 'Снимок уже в загрузках. Нажми, чтобы скачать ещё раз.';
              shotNote.textContent = 'Скачано. Снимок в папке «Загрузки». Можно скачать ещё раз.';
            } else {
              shotBtn.textContent = 'Снимок страницы';
              shotNote.textContent = message || 'Снимок не скачался. Нажми ещё раз.';
            }
          };
          void run({ id: 'screenshot', file: 'tools/screenshot.js', name: 'Снимок страницы' }, { keepMenu: true });
        },
        false,
      );
      shotBtn.setAttribute('data-ch-capture', 'shot');
      list.replaceChildren(regionBtn, pageBtn, tablesBtn, shotBtn, shotNote);
    };

    const groupLabel = (tag) => {
      const value = String(tag || '').toLowerCase();
      if (value === 'таблицы') return 'Таблицы';
      if (value === 'текст') return 'Текст';
      if (value === 'файл') return 'Файлы';
      return 'Прочее';
    };
    // D34: extension menu puts Files first; bookmark keeps Tables first.
    const GROUP_ORDER = window.__CH_EXT__
      ? ['Файлы', 'Таблицы', 'Прочее']
      : ['Таблицы', 'Файлы', 'Прочее'];
    // Bookmark: tables, article, and office documents. Video and screenshots live in the extension.
    const forMenu = (t) => {
      if (t.id === 'text-to-table' || t.id === 'text-to-doc') return null;
      if (window.__CH_EXT__) return t;
      if (t.id === 'screenshot') return null;
      if (t.id === 'media-grab') {
        return {
          ...t,
          name: 'Документы',
          tag: 'текст',
          hint: 'PDF, Word, Excel и другие документы со страницы. Видео и картинки — в расширении.',
          desc: 'PDF, Word, Excel со страницы',
        };
      }
      return t;
    };

    const render = () => {
      const s = q.value.toLowerCase();
      const matched = tools
        .map(forMenu)
        .filter(Boolean)
        .filter((t) => t.id !== 'launcher')
        .filter((t) =>
          (t.name + ' ' + (t.tag || '') + ' ' + (t.desc || '') + ' ' + (t.hint || ''))
            .toLowerCase()
            .includes(s),
        );
      if (!matched.length) {
        const empty = document.createElement('div');
        empty.textContent = 'Ничего не найдено';
        empty.style.cssText = 'font-size:12px;color:var(--ch-muted,#9aa0a6);padding:8px 10px';
        list.replaceChildren(empty);
        return;
      }
      const buckets = new Map();
      matched.forEach((t) => {
        const label = groupLabel(t.tag);
        if (!buckets.has(label)) buckets.set(label, []);
        buckets.get(label).push(t);
      });
      const nodes = [];
      GROUP_ORDER.filter((label) => buckets.has(label)).forEach((label) => {
        const head = document.createElement('div');
        head.setAttribute('data-ch-group', label);
        head.textContent = label;
        head.style.cssText =
          'font-size:11px;font-weight:600;letter-spacing:.02em;color:var(--ch-muted,#9aa0a6);' +
          'padding:8px 10px 2px;text-transform:none';
        nodes.push(head);
        buckets.get(label).forEach((t) => {
          const b = document.createElement('button');
          b.type = 'button';
          const hint = t.hint || t.desc || '';
          const titleEl = document.createElement('div');
          titleEl.textContent = t.name;
          b.appendChild(titleEl);
          if (hint) {
            const hintEl = document.createElement('div');
            hintEl.style.cssText =
              'font-size:11px;color:var(--ch-muted,#9aa0a6);font-weight:400;margin-top:2px';
            hintEl.textContent = hint;
            b.appendChild(hintEl);
          }
          b.className = 'ch-btn ch-btn-block';
          b.style.margin = '3px 0';
          b.title = hint;
          const fatShot = !!(window.__CH_BUNDLE__ && t.id === 'screenshot');
          if (fatShot) {
            b.disabled = true;
            const note = document.createElement('div');
            note.className = 'ch-panel-tip';
            note.style.color = 'var(--ch-warn,#e6c07b)';
            note.textContent = 'Скриншот откроется только из обычной закладки';
            b.appendChild(note);
          }
          b.onclick = (ev) => {
            ev.preventDefault();
            ev.stopPropagation();
            if (fatShot) return;
            if (!window.__CH_EXT__ && t.id === 'media-grab') window.__CH_DOCS_ONLY__ = true;
            else delete window.__CH_DOCS_ONLY__;
            if (t.id === 'screenshot') {
              window.__CH_SHOT_QUIET__ = true;
              window.__CH_SHOT_ON_DONE__ = () => {};
            } else {
              delete window.__CH_SHOT_QUIET__;
              delete window.__CH_SHOT_ON_DONE__;
            }
            void run(t, { keepMenu: t.id === 'screenshot' });
          };
          nodes.push(b);
        });
      });
      list.replaceChildren(...nodes);
    };

    q.oninput = () => {
      if (!bookmarkMenu) render();
    };
    const firstToolButton = () => list.querySelector('button:not([disabled])');
    q.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        firstToolButton()?.click();
        return;
      }
      if (e.key === 'ArrowDown') {
        const btn = firstToolButton();
        if (!btn) return;
        e.preventDefault();
        btn.focus();
      }
    };
    list.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const buttons = [...list.querySelectorAll('button:not([disabled])')];
      const idx = buttons.indexOf(document.activeElement);
      if (idx < 0) return;
      e.preventDefault();
      if (e.key === 'ArrowDown') {
        if (idx < buttons.length - 1) buttons[idx + 1].focus();
        return;
      }
      if (idx === 0) q.focus();
      else buttons[idx - 1].focus();
    });

    const credit = document.createElement('a');
    credit.href = 'https://github.com/bogdanuz';
    credit.target = '_blank';
    credit.rel = 'noopener noreferrer';
    credit.textContent = 'github.com/bogdanuz · ' + CH_VERSION;
    credit.style.cssText =
      'display:block;margin-top:4px;font-size:11px;color:#8b919a;text-align:center;text-decoration:none;flex-shrink:0';
    credit.onmouseenter = () => {
      credit.style.color = 'var(--ch-text,#e8eaed)';
    };
    credit.onmouseleave = () => {
      credit.style.color = '#8b919a';
    };

    let drag = false;
    let sx = 0;
    let sy = 0;
    let ox = 0;
    let oy = 0;
    tip.addEventListener('mousedown', (event) => {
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
      return bottom > 0 ? Math.max(16, Math.round(bottom + 8)) : 16;
    };
    const clampPos = (left, top, panelW, panelH) => {
      const vp = layoutViewport();
      const pad = 8;
      const minTop = topBelowSiteChrome();
      const pw = Math.max(80, Math.min(panelW || 340, vp.width - pad * 2));
      const ph = Math.max(80, Math.min(panelH || 240, vp.height - pad * 2));
      const maxLeft = Math.max(pad, vp.width - pw - pad);
      const maxTop = Math.max(minTop, vp.height - ph - pad);
      return {
        left: Math.round(Math.min(maxLeft, Math.max(pad, left))),
        top: Math.round(Math.min(maxTop, Math.max(minTop, top))),
      };
    };
    const applyClamp = () => {
      if (bookmarkMenu) {
        if (!box.isConnected) {
          box.style.height = 'auto';
          box.style.maxHeight = '80vh';
          return;
        }
        box.style.height = 'auto';
        const needed = box.scrollHeight || 0;
        const vp = layoutViewport();
        const cap = Math.max(280, vp.height - 24);
        const h = Math.min(cap, Math.max(needed || 280, 280));
        box.style.height = h + 'px';
        box.style.maxHeight = 'none';
        const rect = box.getBoundingClientRect();
        const s = clampSize(rect.width || 340, h);
        box.style.width = s.width + 'px';
        const p = clampPos(rect.left, rect.top, s.width, h);
        box.style.left = p.left + 'px';
        box.style.top = p.top + 'px';
        box.style.right = 'auto';
        return;
      }
      const rect = box.getBoundingClientRect();
      const s = clampSize(rect.width || 340, rect.height || 240);
      box.style.width = s.width + 'px';
      box.style.height = s.height + 'px';
      box.style.maxHeight = 'none';
      const p = clampPos(rect.left, rect.top, s.width, s.height);
      box.style.left = p.left + 'px';
      box.style.top = p.top + 'px';
      box.style.right = 'auto';
    };
    const onDragEnd = () => {
      if (!drag) return;
      drag = false;
      applyClamp();
      saveGeom(box);
    };
    const onWinResize = () => {
      applyClamp();
    };
    const onVpResize = () => {
      applyClamp();
    };
    addEventListener('mousemove', onDragMove);
    addEventListener('mouseup', onDragEnd);
    addEventListener('resize', onWinResize);
    window.visualViewport?.addEventListener('resize', onVpResize);

    const GEOM_KEY = 'ch-panel-geom:menu';
    const LEGACY_SIZE_KEY = 'ch-panel-size:menu:' + location.host;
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
    const clampSize = (w, h) => {
      const minW = 280;
      const minH = 240;
      const vp = layoutViewport();
      const maxW = Math.max(minW, vp.width - 24);
      const maxH = Math.max(minH, vp.height - 24);
      return {
        width: Math.round(Math.min(maxW, Math.max(minW, w))),
        height: Math.round(Math.min(maxH, Math.max(minH, h))),
      };
    };
    try {
      const saved = loadGeom();
      if (!bookmarkMenu && saved && saved.width && saved.height) {
        const s = clampSize(+saved.width, +saved.height);
        box.style.width = s.width + 'px';
        box.style.height = s.height + 'px';
        box.style.maxHeight = 'none';
      } else if (bookmarkMenu && saved && saved.width) {
        const s = clampSize(+saved.width, 320);
        box.style.width = s.width + 'px';
      }
      if (saved && Number.isFinite(+saved.left) && Number.isFinite(+saved.top)) {
        const s = clampSize(+saved.width || 340, +saved.height || 240);
        const p = clampPos(+saved.left, +saved.top, s.width, s.height);
        box.style.left = p.left + 'px';
        box.style.top = p.top + 'px';
        box.style.right = 'auto';
      }
    } catch {
      /* ignore */
    }
    applyClamp();
    const grip = document.createElement('div');
    grip.setAttribute('data-ch-resize', '1');
    grip.title = 'Потяни за угол — изменить размер окна';
    grip.style.cssText =
      'position:absolute;right:0;bottom:0;width:16px;height:16px;cursor:se-resize;z-index:3;' +
      'background:linear-gradient(135deg,transparent 55%,var(--ch-muted,#9aa0a6) 55%);border-radius:0 0 10px 0;opacity:.75';
    let resizing = false;
    let rw = 0;
    let rh = 0;
    let rx = 0;
    let ry = 0;
    grip.addEventListener('mousedown', (event) => {
      event.preventDefault();
      event.stopPropagation();
      resizing = true;
      const rect = box.getBoundingClientRect();
      rw = rect.width;
      rh = rect.height;
      rx = event.clientX;
      ry = event.clientY;
    });
    const onResizeMove = (event) => {
      if (!resizing) return;
      const next = clampSize(rw + event.clientX - rx, rh + event.clientY - ry);
      box.style.width = next.width + 'px';
      box.style.height = next.height + 'px';
      box.style.maxHeight = 'none';
      box.style.maxWidth = 'none';
    };
    const onResizeEnd = () => {
      if (!resizing) return;
      resizing = false;
      try {
        saveGeom(box);
      } catch {
        /* ignore */
      }
    };
    addEventListener('mousemove', onResizeMove);
    addEventListener('mouseup', onResizeEnd);

    closeMenu = () => {
      box.remove();
      document.removeEventListener('keydown', onDocKey, true);
      removeEventListener('mousemove', onDragMove);
      removeEventListener('mouseup', onDragEnd);
      removeEventListener('resize', onWinResize);
      window.visualViewport?.removeEventListener('resize', onVpResize);
      removeEventListener('mousemove', onResizeMove);
      removeEventListener('mouseup', onResizeEnd);
      if (window.__ch_menu === box) window.__ch_menu = undefined;
      window.__ch_menu_cleanup = undefined;
    };
    window.__ch_menu_cleanup = () => {
      closeMenu();
    };

    box.append(tip);
    if (!bookmarkMenu) box.append(q);
    box.append(list);
    box.append(credit, grip);
    document.documentElement.appendChild(box);
    if (bookmarkMenu) renderBookmark();
    else render();
    applyClamp();
    if (bookmarkMenu) {
      const pageBtn = list.querySelector('[data-ch-capture="page"]');
      (pageBtn || list.querySelector('button:not([disabled])'))?.focus();
    } else q.focus();

    // Full bookmark embeds an old copy — tip when Pages has a newer version.json.
    if (window.__CH_BUNDLE__) {
      void (async () => {
        const DISMISS_KEY = 'ch-fat-update-dismiss';
        try {
          const url = new URL('../version.json', base).href + '?' + Date.now();
          const res = await fetch(url);
          if (!res.ok || seq !== openSeq || !box.isConnected) return;
          const data = await res.json();
          const remote = String(data?.version || '').trim();
          if (!remote || !chIsNewer(remote, CH_VERSION)) return;
          try {
            if (localStorage.getItem(DISMISS_KEY) === remote) return;
          } catch {
            /* ignore */
          }
          if (seq !== openSeq || !box.isConnected) return;
          const wrap = document.createElement('div');
          wrap.setAttribute('data-ch-fat-update', '1');
          wrap.className = 'ch-panel-tip';
          wrap.style.cssText =
            'margin-top:8px;padding-top:8px;border-top:1px solid var(--ch-line,#2a3038);' +
            'color:var(--ch-warn,#e6c07b);text-align:center';
          wrap.append(
            document.createTextNode(
              'На сайте уже ' +
                remote +
                ' (у тебя ' +
                CH_VERSION +
                '). Обнови полную закладку на сайте ConsoleHelper.',
            ),
          );
          const row = document.createElement('div');
          row.className = 'ch-panel-row';
          row.style.cssText = 'justify-content:center;margin-top:6px';
          const openHub = document.createElement('a');
          openHub.href = 'https://bogdanuz.github.io/ConsoleHelper/';
          openHub.target = '_blank';
          openHub.rel = 'noopener noreferrer';
          openHub.textContent = 'Открыть сайт';
          openHub.style.cssText = 'font-size:11px;color:var(--ch-primary,#3d8bff)';
          const dismiss = document.createElement('button');
          dismiss.type = 'button';
          dismiss.className = 'ch-btn';
          dismiss.textContent = 'Понятно';
          dismiss.style.cssText = 'font-size:11px;padding:4px 8px;min-height:28px';
          dismiss.onclick = () => {
            try {
              localStorage.setItem(DISMISS_KEY, remote);
            } catch {
              /* ignore */
            }
            wrap.remove();
          };
          row.append(openHub, dismiss);
          wrap.appendChild(row);
          box.insertBefore(wrap, credit);
        } catch {
          /* offline / CSP — silently skip */
        }
      })();
    }

    // Extension shell is the local package. Tools on the tab already come from the site.
    const shellVer = String(window.__CH_EXT_VERSION__ || '').trim();
    if (shellVer) {
      void (async () => {
        const DISMISS_KEY = 'ch-shell-update-dismiss';
        const extStorage = (op, value) =>
          new Promise((resolve) => {
            if (!window.__CH_EXT__) {
              resolve(null);
              return;
            }
            const id = 'ch-shell-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
            const onMsg = (event) => {
              if (event.source !== window) return;
              const data = event.data;
              if (!data || data.type !== 'ch-ext-storage-result' || data.id !== id) return;
              removeEventListener('message', onMsg);
              resolve(data);
            };
            addEventListener('message', onMsg);
            window.postMessage({ type: 'ch-ext-storage', id, op, key: DISMISS_KEY, value }, '*');
            setTimeout(() => {
              removeEventListener('message', onMsg);
              resolve(null);
            }, 400);
          });
        try {
          const url = new URL('../version.json', base).href + '?' + Date.now();
          const res = await fetch(url);
          if (!res.ok || seq !== openSeq || !box.isConnected) return;
          const data = await res.json();
          const remote = String(data?.version || '').trim();
          if (!remote || !chIsNewer(remote, shellVer)) return;
          try {
            if (localStorage.getItem(DISMISS_KEY) === remote) return;
          } catch {
            /* ignore */
          }
          const stored = await extStorage('get');
          if (seq !== openSeq || !box.isConnected) return;
          if (stored && stored.ok && String(stored.value || '') === remote) return;
          const wrap = document.createElement('div');
          wrap.setAttribute('data-ch-shell-update', '1');
          wrap.className = 'ch-panel-tip';
          wrap.style.cssText =
            'margin-top:8px;padding-top:8px;border-top:1px solid var(--ch-line,#2a3038);' +
            'color:var(--ch-warn,#e6c07b);text-align:center';
          wrap.append(
            document.createTextNode(
              'На сайте уже ' +
                remote +
                ' (закладка ' +
                shellVer +
                '). Скопируй полную закладку заново.',
            ),
          );
          const row = document.createElement('div');
          row.className = 'ch-panel-row';
          row.style.cssText = 'justify-content:center;margin-top:6px';
          const openHub = document.createElement('a');
          openHub.href = 'https://bogdanuz.github.io/ConsoleHelper/';
          openHub.target = '_blank';
          openHub.rel = 'noopener noreferrer';
          openHub.textContent = 'Открыть сайт';
          openHub.style.cssText = 'font-size:11px;color:var(--ch-primary,#3d8bff)';
          const dismiss = document.createElement('button');
          dismiss.type = 'button';
          dismiss.className = 'ch-btn';
          dismiss.textContent = 'Понятно';
          dismiss.style.cssText = 'font-size:11px;padding:4px 8px;min-height:28px';
          dismiss.onclick = () => {
            try {
              localStorage.setItem(DISMISS_KEY, remote);
            } catch {
              /* ignore */
            }
            void extStorage('set', remote);
            wrap.remove();
          };
          row.append(openHub, dismiss);
          wrap.appendChild(row);
          box.insertBefore(wrap, credit);
        } catch {
          /* offline — the side panel still shows its own line */
        }
      })();
    }
  }

  window.__ch_openMenu = openMenu;

  if (!window.__ch_hotkeyBound && !window.__ch_userscript_bound) {
    window.__ch_hotkeyBound = true;
    window.addEventListener(
      'keydown',
      (e) => {
        if (e.altKey && e.shiftKey && e.code === HOTKEY_CODE) {
          e.preventDefault();
          e.stopPropagation();
          openMenu();
        }
      },
      true,
    );
    if (mode === 'open') {
      toast('Меню готово. Пока страница не обновлена: Alt+Shift+H. После F5 — снова закладка или сниппет.');
    }
  }

  if (mode === 'open') await openMenu();
})();
