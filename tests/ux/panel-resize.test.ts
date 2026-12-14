import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const tools = [
  'text-to-table.js',
  'dom-tables.js',
  'screenshot.js',
  'launcher.js',
];

describe('panel resize grip (§3.1 / §2.2)', () => {
  it('ships a corner handle and remembers size+position across sites', () => {
    for (const name of tools) {
      const code = readFileSync(join(root, 'public/tools', name), 'utf8');
      expect(code, name).toContain('data-ch-resize');
      expect(code, name).toContain('cursor:se-resize');
      expect(code, name).toContain('ch-panel-geom:');
      expect(code, name).toContain('LEGACY_SIZE_KEY');
      expect(code, name).toContain('saveGeom');
      expect(code, name).toMatch(/Потяни за угол/);
    }
  });
});

