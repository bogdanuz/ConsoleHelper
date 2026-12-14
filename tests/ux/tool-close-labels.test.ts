import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('tool close labels', () => {
  it('capture tools name the close button instead of a lone mark', () => {
    for (const file of ['public/tools/text-to-table.js', 'public/tools/dom-tables.js']) {
      const code = readFileSync(join(root, file), 'utf8');
      expect(code, file).toContain('Закрыть');
      expect(code, file).not.toContain("'✕'");
      expect(code, file).not.toContain("'👁'");
      expect(code, file).not.toContain("'↻'");
    }
  });

  it('capture tools offer «В меню» back to the launcher', () => {
    for (const file of [
      'public/tools/text-to-table.js',
      'public/tools/dom-tables.js',
      'public/tools/screenshot.js',
    ]) {
      const code = readFileSync(join(root, file), 'utf8');
      expect(code, file).toContain('В меню');
      expect(code, file).toContain('__ch_back_to_menu');
    }
  });

  it('starter panels sit top-right like the menu (not bottom)', () => {
    for (const file of [
      'public/tools/text-to-table.js',
      'public/tools/dom-tables.js',
      'public/tools/screenshot.js',
    ]) {
      const code = readFileSync(join(root, file), 'utf8');
      expect(code, file).toContain('right:16px;top:16px');
      expect(code, file).not.toContain('right:16px;bottom:16px');
      expect(code, file).not.toContain('top:24px;right:24px');
    }
  });
});
