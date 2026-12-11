# Как выложить сайт самому (GitHub Desktop)

Сайт: **https://bogdanuz.github.io/ConsoleHelper/**  
Репозиторий: **bogdanuz/ConsoleHelper**

Делаешь всё ты через **GitHub Desktop**. Агенту пуш не нужен.

---

## Один раз: первый раз отправить код

1. Открой **GitHub Desktop**.  
2. Добавь этот проект (если ещё не добавлен): File → Add local repository → папка ConsoleHelper.  
3. Слева увидишь список изменённых файлов.  
4. Внизу слева напиши короткое сообщение, например: `Первый выпуск 0.6.0`.  
5. Нажми **Commit to main**.  
6. Нажми **Push origin** (отправить на GitHub).

Если Desktop спрашивает создать репозиторий на GitHub — выбери уже существующий `bogdanuz/ConsoleHelper` или опубликуй, как предложит.

---

## Один раз: включить сайт (Pages)

1. В браузере открой https://github.com/bogdanuz/ConsoleHelper  
2. **Settings** (Настройки) → слева **Pages**.  
3. В блоке **Build and deployment** → **Source** выбери **GitHub Actions**.  
4. Больше ничего выбирать не нужно.

---

## Каждый раз, когда хочешь обновить сайт

1. В GitHub Desktop сделай **Commit**.  
2. Нажми **Push origin**.  
3. На GitHub открой вкладку **Actions** — дождись зелёной галочки у **Deploy GitHub Pages** (обычно 2–5 минут).  
4. Открой https://bogdanuz.github.io/ConsoleHelper/ и обнови страницу (Ctrl+F5).

Если Pages включил **после** первого Push, а Actions уже красный или старый:
1. Actions → последний **Deploy GitHub Pages** → **Re-run all jobs**.

### Нужно ли людям копировать закладку заново

- **Обычная закладка — нет.** Она при каждом нажатии берёт меню с сайта, поэтому новые инструменты появляются у всех сами, сразу после зелёной галочки в Actions.
- **Полная закладка — да.** Меню у неё зашито внутрь, она не обновляется. Ею пользуются только там, где обычная пишет «Failed to fetch». Таким людям после выпуска нужно ещё раз нажать «Скопировать полную закладку» на сайте.

---

## Один раз: описание репозитория (блок About) обновляется само

Описание справа на странице репозитория, ссылка на сайт и метки лежат в файле [`.github/about.json`](../.github/about.json). Когда этот файл меняется и ты делаешь Push, GitHub сам переписывает блок About.

Для этого GitHub нужен ключ с правом менять настройки репозитория. Обычный ключ Actions такого права не имеет, поэтому один раз делаем свой:

1. GitHub → твоя аватарка → **Settings** → внизу слева **Developer settings** → **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Имя: `ConsoleHelper About`. Срок: какой удобно (после срока шаг повторить).
3. **Repository access** → **Only select repositories** → `bogdanuz/ConsoleHelper`.
4. **Permissions** → **Repository permissions** → **Administration** → **Read and write**. Остальное не трогай.
5. **Generate token** и скопируй ключ (он показывается один раз).
6. Открой https://github.com/bogdanuz/ConsoleHelper → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**.
7. Name: `ABOUT_TOKEN`, Secret: вставь ключ → **Add secret**.
8. **Actions** → **Update repository About** → **Run workflow**. Через минуту описание обновится.

Пока секрета нет, проверка не краснеет: она пишет «описание не обновлено» и пропускает шаг. Ключ хранится только в секретах GitHub, в файлы проекта его не клади.

---

## Быстрая проверка после выкладки

Полный список: [`CHECKLIST-0.11.md`](CHECKLIST-0.11.md).

Коротко:

1. Сайт открывается: шаги «Как начать», блок **Failed to fetch**, каталог «Что умеет меню».  
2. Скопируй **обычную** закладку → на странице с таблицей открой меню.  
3. Сними таблицу → фильтр / сумма → скачай **Excel (.xlsx)**.  
4. Если сайт ругается на загрузку — «Скопировать полную закладку» и проверь меню без fetch.

## Что не уезжает на GitHub

Папка `fordelete/`, `concept/`, логи и `node_modules` — только у тебя на диске (см. [`GITIGNORE.md`](GITIGNORE.md)).

---

## Перед коммитом (по желанию)

В папке проекта в терминале:

```bash
npm run verify
```

Если всё зелёное — можно смело Push.
