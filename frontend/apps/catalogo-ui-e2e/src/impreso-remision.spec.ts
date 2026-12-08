import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

// C4 (UI-12 y UI-14): el impreso con datos del documento y firmas, como la remisión de un
// traspaso. Sin tema: claro y oscuro comparan contra la misma captura.

const formatos = ['ticket-80', 'carta'] as const;

test('muestra origen, destino y las dos firmas en cada formato, sin fallas de accesibilidad', async ({ page }) => {
  await page.goto('/print/remision?tema=claro');
  await page.waitForLoadState('networkidle');

  for (const formato of formatos) {
    const impreso = page.locator(`.ui-impreso--${formato}`);
    await expect(impreso.locator('.ui-impreso__datos')).toContainText('Sucursal Norte');
    await expect(impreso.locator('.ui-impreso__firma')).toHaveCount(2);
    await expect(impreso.locator('.ui-impreso__firma').last()).toContainText('Raúl Recibe');
  }
  const resultado = await new AxeBuilder({ page }).include('.ui-impreso').analyze();
  expect(resultado.violations).toEqual([]);
});

for (const tema of ['claro', 'oscuro'] as const) {
  for (const formato of formatos) {
    test(`regresion visual de la remisión ${formato} en tema ${tema}`, async ({ page }) => {
      await page.setViewportSize({ width: 1280, height: 900 });
      await page.goto(`/print/remision?tema=${tema}`);
      await page.waitForLoadState('networkidle');

      // Mismo recorte que impresos.spec.ts: el interior entero, sin el pixel del borde.
      const impreso = page.locator(`.ui-impreso--${formato}`);
      await impreso.scrollIntoViewIfNeeded();
      const caja = await impreso.boundingBox();
      if (caja === null) throw new Error('La remisión no tiene caja visible.');
      const x = Math.ceil(caja.x);
      const y = Math.ceil(caja.y);
      const recorte = { x, y, width: Math.floor(caja.x + caja.width) - x - 1, height: Math.floor(caja.y + caja.height) - y - 1 };
      await expect(page).toHaveScreenshot(`remision-${formato}.png`, { clip: recorte });
    });
  }
}
