import './styles.css';
import { LAUNCHER_HOTKEY, buildBookmarkletReadable } from './ui/bookmarklet';

const app = document.querySelector('#app');
if (!app) throw new Error('#app missing');

document.body.classList.add('hub');

const base = new URL('.', location.href).href;

app.innerHTML = `
  <main class="wrap">
    <header class="hero">
      <h1 class="brand">ConsoleHelper</h1>
      <p class="lead">
        Закладка собирает таблицу с открытой страницы и сохраняет файл в «Загрузки».
        Данные со страницы никуда не уходят.
      </p>
    </header>

    <div class="product-switch" role="tablist" aria-label="Что поставить">
      <button type="button" class="product-tab is-on" role="tab" data-show="bookmark" aria-selected="true">Закладка</button>
      <button type="button" class="product-tab" role="tab" data-show="full" aria-selected="false">Полная закладка</button>
    </div>

    <section class="product-panel" id="bookmark" data-product-panel role="tabpanel">
      <h2 class="section-title">Закладка</h2>
      <p class="catalog-note">
        Кнопка в панели закладок. Ставится один раз.
        На странице с таблицей нажимаешь её — открывается меню.
        Пока страницу не обновил, меню снова открывается клавишами <kbd>${LAUNCHER_HOTKEY}</kbd>.
      </p>
      <h3 class="product-sub">Что делает</h3>
      <ul class="onboard-how">
        <li><strong>Вся страница</strong> — таблица со всего экрана, сразу редактор.</li>
        <li><strong>Выбрать область</strong> — обводишь кусок, тот же редактор.</li>
        <li><strong>Готовые таблицы</strong> — рамка и «Открыть» на каждой таблице. Нажал — эта таблица в редакторе. Нет таблиц — кнопка серая, на ней 0.</li>
        <li><strong>Снимок страницы</strong> — картинка страницы в «Загрузки».</li>
      </ul>
      <p class="catalog-note">
        В редакторе правишь ячейки и скачиваешь Excel, Word, PDF, Markdown, CSV или HTML.
      </p>
      <h3 class="product-sub">Как поставить</h3>
      <ol class="onboard-how">
        <li>Нажми «Скопировать закладку».</li>
        <li>Открой панель закладок: Windows <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>B</kbd>, Mac <kbd>Shift</kbd>+<kbd>Command</kbd>+<kbd>B</kbd>.</li>
        <li>Создай закладку. Имя — ConsoleHelper. В поле адреса вставь скопированное (<kbd>Ctrl</kbd>+<kbd>V</kbd>).</li>
        <li>Открой страницу с таблицей и нажми закладку. На пустой вкладке меню не появится.</li>
      </ol>
      <div class="onboard-actions">
        <button type="button" class="hub-btn hub-btn-primary" data-bookmark-copy>Скопировать закладку</button>
      </div>
      <p class="onboard-copied" data-bookmark-ok hidden>Скопировано. Создай закладку и вставь команду в адрес.</p>
      <p class="onboard-error" data-bookmark-error hidden>Не удалось скопировать. Выдели команду ниже и нажми Ctrl+C.</p>
      <textarea class="paste-area" data-bookmark-fallback hidden readonly aria-label="Команда закладки"></textarea>
    </section>

    <section class="product-panel" id="full" data-product-panel hidden role="tabpanel">
      <h2 class="section-title">Полная закладка</h2>
      <p class="catalog-note">
        Меню обычной закладки каждый раз скачивается с сайта.
        Если страница это запрещает, будет ошибка <strong>Failed to fetch</strong>.
        Полная закладка уже содержит меню и с сайта больше ничего не берёт.
        После обновления ConsoleHelper скопируй её заново.
      </p>
      <h3 class="product-sub">Когда она нужна</h3>
      <ul class="onboard-how">
        <li>На экране <strong>Failed to fetch</strong> или «Меню не загрузилось».</li>
        <li>Снимок страницы из неё может не скачаться. Таблица собирается.</li>
      </ul>
      <h3 class="product-sub">Как поставить</h3>
      <ol class="onboard-how">
        <li>Нажми кнопку ниже.</li>
        <li>Создай вторую закладку тем же способом: панель закладок, новое имя, в адрес — вставка.</li>
      </ol>
      <div class="paste-actions">
        <button type="button" class="hub-btn hub-btn-primary" data-fat-copy>Скопировать полную закладку</button>
      </div>
      <p class="paste-status" data-fat-status></p>
    </section>
  </main>
`;

const panels = [...app.querySelectorAll<HTMLElement>('[data-product-panel]')];
const tabs = [...app.querySelectorAll<HTMLButtonElement>('[data-show]')];

function showProduct(id: string) {
  const known = panels.some((panel) => panel.id === id);
  const next = known ? id : 'bookmark';
  for (const panel of panels) panel.hidden = panel.id !== next;
  for (const tab of tabs) {
    const on = tab.dataset.show === next;
    tab.classList.toggle('is-on', on);
    tab.setAttribute('aria-selected', on ? 'true' : 'false');
  }
}

for (const tab of tabs) {
  tab.addEventListener('click', () => {
    const id = tab.dataset.show || 'bookmark';
    showProduct(id);
    history.replaceState(null, '', '#' + id);
  });
}

const start = (location.hash || '#bookmark').replace('#', '');
showProduct(start);

const copyBtn = app.querySelector('[data-bookmark-copy]') as HTMLButtonElement;
const copyOk = app.querySelector('[data-bookmark-ok]') as HTMLElement;
const copyError = app.querySelector('[data-bookmark-error]') as HTMLElement;
const copyFallback = app.querySelector('[data-bookmark-fallback]') as HTMLTextAreaElement;

copyBtn.addEventListener('click', async () => {
  const command = buildBookmarkletReadable(base);
  copyOk.hidden = true;
  copyError.hidden = true;
  copyFallback.hidden = true;
  try {
    await navigator.clipboard.writeText(command);
    copyOk.hidden = false;
    copyBtn.textContent = 'Скопировано';
    copyBtn.classList.add('hub-btn-ok');
  } catch {
    copyBtn.textContent = 'Скопировать закладку';
    copyBtn.classList.remove('hub-btn-ok');
    copyError.hidden = false;
    copyError.textContent = 'Не удалось скопировать. Выдели команду ниже и нажми Ctrl+C.';
    copyFallback.hidden = false;
    copyFallback.value = command;
  }
});

const fatBtn = app.querySelector('[data-fat-copy]') as HTMLButtonElement;
const fatStatus = app.querySelector('[data-fat-status]') as HTMLElement;
fatBtn.addEventListener('click', async () => {
  fatStatus.textContent = 'Загружаю…';
  try {
    const res = await fetch(new URL('fat-bookmarklet.txt', base).href + '?' + Date.now());
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const text = (await res.text()).trim();
    if (!text.startsWith('javascript:')) throw new Error('Файл закладки повреждён');
    await navigator.clipboard.writeText(text);
    fatStatus.textContent = 'Скопировано. Создай закладку и вставь команду в адрес.';
  } catch {
    fatStatus.textContent = 'Не удалось скопировать. Обнови страницу и нажми ещё раз.';
  }
});
