/**
 * @vitest-environment jsdom
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('in-panel rebuild ask (§7.5)', () => {
  it('text-to-table keeps the dirty rebuild ask inside the panel', () => {
    const code = readFileSync(join(root, 'public/tools/text-to-table.js'), 'utf8');
    expect(code).toContain("data-ch-ask");
    expect(code).toContain('Собрать заново');
    expect(code).toContain('Оставить правки');
    expect(code).not.toMatch(/\bconfirm\s*\(/);
  });

  it('dom-tables keeps the dirty rebuild ask inside the panel', () => {
    const code = readFileSync(join(root, 'public/tools/dom-tables.js'), 'utf8');
    expect(code).toContain("data-ch-ask");
    expect(code).toContain('Собрать заново');
    expect(code).toContain('Оставить правки');
    expect(code).not.toMatch(/\bconfirm\s*\(/);
  });
});
