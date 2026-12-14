/**
 * @vitest-environment jsdom
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  CH_PANEL_SHELL_CSS,
  CH_STARTER_PANEL_STYLE,
  CH_TOKENS_CSS,
  CH_TOKENS_INJECT,
  ensureChTokens,
} from '../../src/core/chTheme';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('chTheme', () => {
  it('injects --ch-* once and upgrades shell classes', () => {
    document.head.innerHTML = '';
    const first = ensureChTokens(document);
    const second = ensureChTokens(document);
    expect(first).toBeTruthy();
    expect(second).toBe(first);
    expect(document.getElementById('ch-tokens')?.textContent).toContain('--ch-primary');
    expect(document.getElementById('ch-tokens')?.textContent).toContain('.ch-panel-title');
    expect(CH_TOKENS_CSS).toContain('--ch-bg');
    expect(CH_PANEL_SHELL_CSS).toContain('.ch-panel-footer');
    expect(CH_PANEL_SHELL_CSS).toContain('color-scheme:dark');
    expect(CH_PANEL_SHELL_CSS).toContain('background-color:#1558c0 !important');
    expect(CH_PANEL_SHELL_CSS).toContain('overflow-wrap:anywhere');
    expect(CH_PANEL_SHELL_CSS).toContain('max-height:calc(100vh - 32px)');
    expect(CH_STARTER_PANEL_STYLE).toContain('right:16px;top:16px');
  });

  it('upgrades an old inject that had only color tokens', () => {
    document.head.innerHTML = '';
    const style = document.createElement('style');
    style.id = 'ch-tokens';
    style.textContent = ':root{--ch-bg:#171a1f}';
    document.head.appendChild(style);
    ensureChTokens(document);
    expect(document.getElementById('ch-tokens')?.textContent).toContain('.ch-panel-status');
  });

  it('keeps public/ch-ui.css aligned with core token and shell names', () => {
    const css = readFileSync(join(root, 'public/ch-ui.css'), 'utf8');
    for (const name of [
      '--ch-bg',
      '--ch-surface',
      '--ch-text',
      '--ch-primary',
      '--ch-success',
      '--ch-danger',
      '--ch-radius',
      '.ch-panel-title',
      '.ch-panel-status',
      '.ch-panel-footer',
      '.ch-panel-wide',
      '.ch-panel-studio',
      '.ch-panel-body',
      '.ch-btn',
      '.ch-btn-primary',
      '.ch-btn-danger',
      '.ch-status-ok',
    ]) {
      expect(css).toContain(name);
      expect(CH_TOKENS_CSS + CH_PANEL_SHELL_CSS).toContain(name.replace(/^\./, '.'));
    }
  });

  it('bookmark tools inject panel shell classes', () => {
    for (const file of [
      'public/tools/launcher.js',
      'public/tools/text-to-table.js',
      'public/tools/dom-tables.js',
      'public/tools/screenshot.js',
    ]) {
      const code = readFileSync(join(root, file), 'utf8');
      expect(code, file).toContain('.ch-panel-title');
      expect(code, file).toContain('var(--ch-');
    }
  });

  it('starter tools use the shared panel shell order classes', () => {
    for (const file of [
      'public/tools/text-to-table.js',
      'public/tools/dom-tables.js',
      'public/tools/screenshot.js',
    ]) {
      const code = readFileSync(join(root, file), 'utf8');
      expect(code, file).toContain("className = 'ch-panel");
      expect(code, file).toContain('ch-panel-title');
      expect(code, file).toContain('ch-panel-status');
      expect(code, file).toContain('ch-panel-footer');
    }
    for (const file of ['public/tools/screenshot.js']) {
      const code = readFileSync(join(root, file), 'utf8');
      expect(code, file).toContain('ch-panel-wide');
    }
    for (const file of ['public/tools/text-to-table.js', 'public/tools/dom-tables.js']) {
      const code = readFileSync(join(root, file), 'utf8');
      expect(code, file).toContain('ch-panel-studio');
      expect(code, file).toContain('ch-panel-body');
    }
  });

  it('inject string matches tool copies', () => {
    expect(CH_TOKENS_INJECT).toContain('.ch-panel-footer');
    expect(CH_TOKENS_INJECT).toContain('.ch-btn:hover');
    expect(CH_TOKENS_INJECT).toContain('aria-busy');
    const tool = readFileSync(join(root, 'public/tools/screenshot.js'), 'utf8');
    expect(tool).toContain('.ch-panel-footer');
    expect(tool).toContain('.ch-btn');
  });

  it('screenshot and launcher use shared button classes', () => {
    const shot = readFileSync(join(root, 'public/tools/screenshot.js'), 'utf8');
    expect(shot).toContain('ch-btn ch-btn-primary');
    expect(shot).toContain('ch-btn-danger');
    expect(shot).toContain('ch-status-err');
    const launcher = readFileSync(join(root, 'public/tools/launcher.js'), 'utf8');
    expect(launcher).toContain("className = 'ch-panel ch-ui'");
    expect(launcher).toContain('ch-btn ch-btn-block');
  });
});

