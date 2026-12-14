import { describe, expect, it } from 'vitest';
import { ensureCatalogHeaders } from '../../src/core/captureModes';
import { normalizeRows } from '../../src/core/normalizeRows';
import { scrubTableRows } from '../../src/core/scrubCells';

/**
 * Neutral demo catalog: current + old price, discount, rating, brand.
 * No real marketplace names.
 */
describe('sample: catalog headers (price / old price / brand)', () => {
  const before = [
    ['Sample wireless headphones Pro', '4 990', '6 990', '-28%', '4,7', '128 отзывов', 'DemoAudio'],
    ['склад'],
    ['Demo desk lamp Mini', '1 250', '1 790', '-30%', '4,2', '34 отзыва', 'LiteHome'],
    ['пункт выдачи'],
    ['Sample USB hub 4-port', '890', '1 190', '-25%', '5', '9 отзывов', 'PortGear'],
    ['в наличии'],
  ];

  it('scrubs warehouse chrome then labels Цена / Старая цена / Бренд', () => {
    const scrubbed = scrubTableRows(before).rows;
    expect(scrubbed.some((r) => /склад|пункт|наличи/i.test(r.join(' ')))).toBe(false);

    const { rows: merged } = normalizeRows(scrubbed, {
      mergeIdRows: false,
      splitMultilineName: false,
      mergeMetricRows: false,
    });
    const { rows, added } = ensureCatalogHeaders(merged);
    expect(added).toBe(true);
    expect(rows[0]).toEqual([
      'Название',
      'Цена',
      'Старая цена',
      'Скидка',
      'Рейтинг',
      'Отзывы',
      'Бренд',
    ]);
    expect(rows).toHaveLength(4);
    expect(rows[1]![0]).toBe('Sample wireless headphones Pro');
    expect(rows[1]![1]).toBe('4 990');
    expect(rows[1]![2]).toBe('6 990');
    expect(rows[1]![6]).toBe('DemoAudio');
  });
});
