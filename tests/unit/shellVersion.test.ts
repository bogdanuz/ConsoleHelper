/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from 'vitest';
import { compareShellVersion, isNewerVersion } from '../../src/core/shellVersion';

describe('compareShellVersion', () => {
  it('orders dotted versions and ignores a leading v', () => {
    expect(isNewerVersion('0.29.29', '0.29.28')).toBe(true);
    expect(isNewerVersion('0.29.9', '0.29.10')).toBe(false);
    expect(isNewerVersion('0.30.0', '0.29.29')).toBe(true);
    expect(isNewerVersion('v1.2.3', '1.2.3')).toBe(false);
    expect(isNewerVersion('1.2.3', '1.2.3')).toBe(false);
  });

  it('asks to copy the full bookmark only when the site is newer', () => {
    const update = compareShellVersion({ remote: '0.29.30', local: '0.29.29' });
    expect(update.kind).toBe('update');
    expect(update.warn).toBe(true);
    expect(update.text).toBe(
      'На сайте уже 0.29.30 (закладка 0.29.29). Скопируй полную закладку заново.',
    );
    const same = compareShellVersion({ remote: '0.29.29', local: '0.29.29' });
    expect(same.kind).toBe('current');
    expect(same.warn).toBe(false);
    expect(same.text).toMatch(/как на сайте/);
    const ahead = compareShellVersion({ remote: '0.29.28', local: '0.29.29' });
    expect(ahead.kind).toBe('ahead');
    expect(ahead.text).toMatch(/новее сайта/);
  });

  it('keeps a quiet line after «Понятно» for that site version', () => {
    const hidden = compareShellVersion({
      remote: '0.29.30',
      local: '0.29.29',
      dismissed: '0.29.30',
    });
    expect(hidden.kind).toBe('hidden');
    expect(hidden.warn).toBe(false);
    const next = compareShellVersion({
      remote: '0.29.31',
      local: '0.29.29',
      dismissed: '0.29.30',
    });
    expect(next.kind).toBe('update');
  });

  it('stays calm when the site version did not load', () => {
    const missing = compareShellVersion({ remote: '', local: '0.29.29' });
    expect(missing.kind).toBe('unknown');
    expect(missing.text).toMatch(/Не удалось сверить/);
    expect(missing.text).not.toMatch(/chrome:\/\/extensions/);
  });
});
