import { expect, test } from '@playwright/test';

test.describe('hub products', () => {
  test('two products: bookmark and full bookmark', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: async () => undefined },
      });
    });

    await page.goto('./');
    await expect(page.getByRole('heading', { name: 'ConsoleHelper' })).toBeVisible();
    await expect(page.getByText(/Закладка собирает таблицу/)).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Закладка', exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Закладка', exact: true })).toBeVisible();
    await expect(page.getByText('Вся страница').first()).toBeVisible();
    await expect(page.getByRole('button', { name: 'Скопировать закладку' })).toBeVisible();

    await page.getByRole('button', { name: 'Скопировать закладку' }).click();
    await expect(page.getByText('Скопировано. Создай закладку')).toBeVisible();

    await page.getByRole('tab', { name: 'Полная закладка', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Полная закладка' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Скопировать полную закладку' })).toBeVisible();
    await expect(page.locator('#full')).toContainText('Failed to fetch');

    await expect(page.getByRole('tab', { name: 'Расширение', exact: true })).toHaveCount(0);
    await expect(page.getByText(/для работы|для дома/i)).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'PDF → текст' })).toHaveCount(0);
  });
});
