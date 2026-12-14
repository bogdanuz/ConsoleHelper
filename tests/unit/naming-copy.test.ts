import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { formatCaptureStatus } from '../../src/core/detectLayout';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('naming copy (§3.4 in-tool)', () => {
  it('table status speaks plainly without jargon', () => {
    expect(formatCaptureStatus([['a', '1'], ['b', '2']], '', 2)).toBe(
      'В таблице: 2 строк, 2 столбцов. убрано 2 лишних строк',
    );
    for (const file of ['public/tools/text-to-table.js', 'public/tools/dom-tables.js']) {
      const code = readFileSync(join(root, file), 'utf8');
      expect(code, file).toContain('В таблице:');
      expect(code, file).toContain('лишних строк');
      expect(code, file).not.toContain('служебных строк');
      expect(code, file).not.toContain('Собрано ${');
      expect(code, file).not.toContain('правки вручную');
    }
  });

  it('studio toggles avoid ВКЛ/ВЫКЛ shorthand', () => {
    const code = readFileSync(join(root, 'public/tools/table-studio.js'), 'utf8');
    expect(code).toContain('Пустые строки скрыты');
    expect(code).toContain('Убрать нули');
    expect(code).toContain('Выделить всё');
    expect(code).toContain('Скрыть пустые столбцы');
    expect(code).toContain('Копировать выделенное');
    expect(code).toContain('Поиск по таблице');
    expect(code).toContain('Строки ↔ столбцы');
    expect(code).toContain('Шапка закреплена');
    expect(code).toContain('Числа как на странице');
    expect(code).toContain('Строка заголовков есть');
    expect(code).not.toMatch(/ВКЛ|ВЫКЛ/);
  });

  it('table tune panel uses plain labels', () => {
    const code = readFileSync(join(root, 'public/tools/text-to-table.js'), 'utf8');
    expect(code).toContain('Границы ячеек');
    expect(code).toContain('Сливать слова ближе');
    expect(code).toContain('Разделять столбцы дальше');
    expect(code).not.toContain("'Точнее'");
    expect(code).not.toContain('Склейка, px');
  });

  it('table download offers Word without an article editor', () => {
    const code = readFileSync(join(root, 'public/tools/text-to-table.js'), 'utf8');
    expect(code).toContain('Скачать Word');
    expect(code).toContain('Скачать PDF');
    expect(code).toContain('Скачать Markdown');
    expect(code).toContain('textBtn.hidden = true');
  });
});
