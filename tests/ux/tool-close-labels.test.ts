import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('tool close labels', () => {
  it('capture tools name the close button instead of a lone mark', () => {
    for (const file of ['public/tools/text-to-table.js', 'public/tools/cards-to-table.js', 'public/tools/dom-tables.js']) {
      const code = readFileSync(join(root, file), 'utf8');
      expect(code, file).toContain('Закрыть');
      expect(code, file).not.toContain("'✕'");
      expect(code, file).not.toContain("'👁'");
      expect(code, file).not.toContain("'↻'");
    }
  });
});
