import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ONBOARDING_STEPS } from '../../src/ui/onboarding';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

describe('hub product switch', () => {
  it('keeps the unused wizard helpers short and labeled', () => {
    expect(ONBOARDING_STEPS.every((s) => s.ctaLabel.length > 0)).toBe(true);
    const copy = ONBOARDING_STEPS.filter((s) => s.cta === 'copy');
    expect(copy).toHaveLength(1);
    const use = ONBOARDING_STEPS.find((s) => s.id === 'use')!;
    expect(use.how.length).toBeLessThanOrEqual(4);
    expect(use.how.join(' ')).toMatch(/как на странице/i);
  });

  it('uses one block and two product tabs', () => {
    const main = readFileSync(join(root, 'src/main.ts'), 'utf8');
    const css = readFileSync(join(root, 'src/styles.css'), 'utf8');
    expect(main).toContain('hub-btn-primary');
    expect(main).toContain("classList.add('hub')");
    expect(main).toContain('id="bookmark"');
    expect(main).toContain('id="full"');
    expect(main).not.toContain('id="extension"');
    expect(main).not.toContain('Скачать расширение');
    expect(main).not.toContain('ConsoleHelper-setup.cmd');
    expect(main).not.toMatch(/для работы|для дома|Не сработало на работе|Что не обещаем|demo-table/i);
    expect(css).toContain('.product-tab');
    expect(css).toContain('body.hub');
  });
});
