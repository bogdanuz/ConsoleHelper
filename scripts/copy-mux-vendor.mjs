import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const pkgDir = dirname(require.resolve('mux.js/package.json'));
const src = join(pkgDir, 'dist', 'mux-mp4.min.js');
const destDir = join(root, 'public', 'vendor');
mkdirSync(destDir, { recursive: true });
const dest = join(destDir, 'mux-mp4.min.js');
copyFileSync(src, dest);
console.log('copied', dest);
