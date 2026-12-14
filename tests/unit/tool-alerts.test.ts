/**
 * @vitest-environment jsdom
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('tool errors stay in the panel', () => {
  it('text and table tools do not open a browser alert', () => {
    for (const file of ['public/tools/text-to-table.js', 'public/tools/dom-tables.js']) {
      const code = readFileSync(join(root, file), 'utf8');
      expect(code, file).not.toMatch(/alert\s*\(/);
    }
  });

  it('table tools do not use browser confirm windows', () => {
    for (const file of ['public/tools/text-to-table.js', 'public/tools/dom-tables.js']) {
      const code = readFileSync(join(root, file), 'utf8');
      expect(code, file).not.toMatch(/\bconfirm\s*\(/);
    }
  });

  it('text tool names the two capture actions in short words', () => {
    const code = readFileSync(join(root, 'public/tools/text-to-table.js'), 'utf8');
    expect(code).toContain("'Вся страница'");
    expect(code).toContain("'Прокрутить и собрать'");
    expect(code).toContain("'Только видимое'");
    expect(code).toContain('data-ch-capture-scroll');
    expect(code).toContain('В этой области таблица не нашлась');
  });

  it('shows the missing-table note on the panel instead of a browser window', () => {
    const code = readFileSync(join(root, 'public/tools/text-to-table.js'), 'utf8');
    (0, eval)(code);
    const button = [...document.querySelectorAll('button')].find((item) => item.textContent === 'Вся страница');
    button?.click();
    expect(document.body.textContent || '').toContain('В этой области таблица не нашлась');
    (window as unknown as { __tx?: { destroy: () => void } }).__tx?.destroy();
  });

});
