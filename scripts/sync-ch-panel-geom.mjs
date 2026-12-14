import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const geom = readFileSync(join(root, 'public/tools/ch-panel-geom.js'), 'utf8').trimEnd();

const files = [
  'public/tools/dom-tables.js',
  'public/tools/text-to-table.js',
  'public/tools/screenshot.js',
  'public/tools/cards-to-table.js',
];

const marker = 'if (window.__ch_panelGeom) return;';
const re = new RegExp(
  `\\(\\(\\) => \\{\\s*${marker.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s\\S]*?\\}\\)\\(\\);\\s*`,
);

for (const rel of files) {
  const path = join(root, rel);
  let s = readFileSync(path, 'utf8');
  if (!s.includes(marker)) {
    console.log('SKIP (no geom block)', rel);
    continue;
  }
  if (!re.test(s)) {
    console.log('NO MATCH', rel);
    continue;
  }
  s = s.replace(re, `${geom}\n`);
  writeFileSync(path, s);
  console.log('ok', rel);
}