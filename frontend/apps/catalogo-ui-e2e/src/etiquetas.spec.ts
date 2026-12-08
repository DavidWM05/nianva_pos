import { expect, test } from '@playwright/test';

test('muestra barras y código legible en los dos formatos', async ({ page }) => {
  await page.goto('/print/etiquetas?tema=claro');
  await expect(page.locator('ui-etiquetas svg rect').first()).toBeVisible();
  const codigo = await page.locator('ui-etiquetas svg').first().locator('text').allTextContents();
  expect(codigo.join('')).toBe('7501031311309');
  await expect(page.locator('.ui-etiquetas--termica article')).toHaveCount(1);
});

for (const tema of ['claro', 'oscuro'] as const) {
  for (const formato of ['carta', 'termica'] as const) {
    test(`regresion visual de etiquetas ${formato} en tema ${tema}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`/print/etiquetas?tema=${tema}`);
      const vista = page.locator('ui-etiquetas').nth(formato === 'carta' ? 0 : 1);
      await expect(vista.locator('svg rect').first()).toBeVisible();
      await expect(vista).toHaveScreenshot(`etiquetas-${formato}.png`);
    });
  }
}
