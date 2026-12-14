import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const tools = ['text-to-table.js', 'dom-tables.js'];

describe('one panel studio shell (§7.5)', () => {
  it('docks the editor top-right and hides the starter panel while open', () => {
    for (const name of tools) {
      const code = readFileSync(join(root, 'public/tools', name), 'utf8');
      expect(code, name).not.toContain('left:5%');
      expect(code, name).not.toMatch(/width:90%;height:80%/);
      expect(code, name).toContain('right:16px;top:16px');
      expect(code, name).toContain('width:min(92vw,960px)');
      expect(code, name).toContain('ch-panel-studio');
      expect(code, name).toContain('ch-panel-body');
      expect(code, name).toContain("panel.style.display = 'none'");
      expect(code, name).toContain("panel.style.display = 'flex'");
    }
  });
});
