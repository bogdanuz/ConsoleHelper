import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');

describe('repository About and README', () => {
  it('keeps the About file within GitHub limits', () => {
    const about = JSON.parse(read('.github/about.json')) as { description: string; homepage: string; topics: string[] };
    expect(about.description.length).toBeGreaterThan(20);
    expect(about.description.length).toBeLessThanOrEqual(350);
    expect(about.homepage).toBe('https://bogdanuz.github.io/ConsoleHelper/');
    expect(about.topics.length).toBeLessThanOrEqual(20);
    about.topics.forEach((topic) => expect(topic).toMatch(/^[a-z0-9][a-z0-9-]{0,49}$/));
  });

  it('shows the same version in README, package.json, and the menu', () => {
    const version = (JSON.parse(read('package.json')) as { version: string }).version;
    expect(read('README.md')).toContain(`**Версия ${version}**`);
    expect(read('public/tools/launcher.js')).toContain(`'${version}'`);
  });

  it('lists every menu tool in README', () => {
    const tools = JSON.parse(read('public/tools.json')) as { id: string; name: string }[];
    const readme = read('README.md');
    tools.filter((tool) => tool.id !== 'launcher').forEach((tool) => expect(readme, tool.name).toContain(tool.name));
  });
});
