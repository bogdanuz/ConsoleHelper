---
name: tool-panel-ux
description: >-
  Layout and wording for ConsoleHelper in-page tool panels. Use when editing
  a tool window, its buttons, status line, progress, close control, or overlay.
---

# Tool panel

Applies to the menu, «Текст → таблица», «Найти таблицы», «Карточки → таблица», «Скриншот», and the editor. PDF is not in the menu.

## Window

- Dark panel (`#171a1f`), text `#e8eaed`, one main action `#3d8bff`, download `#1a7f37`, close `#a00`. Font `system-ui`.
- Editor has two rows. Row 1 is the view («Назад», «Как на странице», «Умная вёрстка», column distance). Row 2 is save («Скачать Excel» first). No second «Закрыть» inside the editor. «Закрыть» on the outer card removes the tool.
- Status is words: «12 строк, 4 столбцов». Do not write «Слов:».
- Pixel fields stay behind «Точнее». Defaults stay 6 and 14 until the person presses «Столбцы ближе» or «Столбцы дальше».
- «Найти таблицы» badges say «Открыть».
- «Карточки → таблица» and «Скриншот» use the same card: title, one status line, primary button, «Закрыть» last. The screenshot card does not slide itself off the screen.
- «Скачать со страницы» is a draggable window: Изображения, Аудио, Видео, Файлы, Иконки, an extension filter row, and «Скачать архивом». Audio can play and pause. Images have list and tile views; icons start as tiles. «Мелочи скрыты» can be turned off. A stream quality row has «Собрать файл»; while it runs, the note shows pieces done and the button becomes «Остановить». Refusals (DRM, live) are one plain sentence.
- «Текст → текст» uses the same draggable window: «Вся статья», «Обвести кусок», optional «Оглавление», optional «Картинки: есть / нет», then «Скачать Word» and «Сохранить PDF». A click on a preview block drops it; a second click brings it back. A picture that does not open shows a sentence, not a broken icon.
- Full bookmark tip: «Меню уже внутри закладки. После обновления сайта скопируй её снова.»
- The close control is a button labeled «Закрыть». Esc closes the top layer. A second Esc may close the tool when a nested editor is open; say so in the status.
- Opening the tool again removes the previous one.
- A progress row does not push the text that is already on screen. Reserve its height; hide it with visibility, not by removing the block.
- Errors stay in the panel. Do not call `alert`.

## Words

- The label says what will happen on the screen. Gloss a new term in the same sentence.
- Do not use a lone symbol as the only label (`✕`, an eye, a refresh arrow).
- Hints match the button. Do not describe a different mode than the one that runs.

## Fit

- On a narrow window, do not stack the page and the text into an unreadable pile when they are one tool (`flex-wrap: nowrap` plus scroll).
- «Текст → таблица» keeps «Как на странице» and «Умная вёрстка». Do not rename them and do not change when the smart layout turns on by itself.
