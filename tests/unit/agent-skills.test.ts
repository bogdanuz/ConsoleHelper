import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const skillsDir = join(root, '.cursor/skills');

const retired = ['static-tool-hub-architecture', 'table-pipeline-product'];
const ghosts = ['product-owner-plain', 'github-pages-static', 'ux-ui-2026-minimal'];

const localBacklog = new Set(['pdf-browser']);

function skillNames(): string[] {
  return readdirSync(skillsDir).filter((name) => {
    if (localBacklog.has(name)) return false;
    const skill = join(skillsDir, name, 'SKILL.md');
    try {
      return statSync(skill).isFile();
    } catch {
      return false;
    }
  });
}

describe('agent skills inventory', () => {
  const names = skillNames();

  it('each skill name matches its folder and says when to use it', () => {
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) {
      const text = readFileSync(join(skillsDir, name, 'SKILL.md'), 'utf8');
      expect(text.startsWith('---\n'), name).toBe(true);
      expect(text).toMatch(new RegExp(`name: ${name}\\n`));
      expect(text).toMatch(/Use when/);
    }
  });

  it('AGENTS.md and docs/SKILLS.md list every live skill', () => {
    const agents = readFileSync(join(root, 'AGENTS.md'), 'utf8');
    const inventory = readFileSync(join(root, 'docs/SKILLS.md'), 'utf8');
    for (const name of names) {
      expect(agents, name).toContain(name);
      expect(inventory, name).toContain(name);
    }
  });

  it('retired and never-installed names are not live skills', () => {
    const agents = readFileSync(join(root, 'AGENTS.md'), 'utf8');
    const inventory = readFileSync(join(root, 'docs/SKILLS.md'), 'utf8');
    const voice = readFileSync(join(root, '.cursor/rules/product-voice.mdc'), 'utf8');
    for (const name of retired) {
      expect(names, name).not.toContain(name);
      expect(agents, name).not.toContain(name);
      expect(inventory, name).not.toContain(`| \`${name}\``);
    }
    for (const name of ghosts) {
      expect(names, name).not.toContain(name);
      expect(agents, name).not.toContain(name);
      expect(voice, name).not.toContain(name);
    }
  });
});
