import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test } from '@playwright/test';

import { asegurarCajaAbierta } from '../soporte/api';
import { prepararProductosMarco } from '../soporte/backend';
import { iniciarSesion } from '../soporte/sesion';

const productos = Array.from({ length: 30 }, (_, indice) => `Producto marco ${indice + 100}`);

test.beforeAll(() => {
  prepararProductosMarco('vendedor@abarrotes.test', productos);
});

test('el marco de venta mantiene Cobrar en la ventana con treinta líneas', async ({ page }) => {
  test.setTimeout(240000);
  await page.setViewportSize({ width: 1366, height: 768 });
  await iniciarSesion(page, 'vendedor@abarrotes.test');
  await asegurarCajaAbierta(page);
  await page.goto('/tpv/venta');
  const buscador = page.getByRole('combobox', { name: 'Producto', exact: true });
  for (const producto of productos) {
    await buscador.fill(producto);
    await page.getByRole('option', { name: producto, exact: true }).click();
    await page.getByRole('combobox', { name: 'Variante' }).click();
    await page.getByRole('option').first().click();
    await page.getByRole('button', { name: /Agregar línea$/ }).click();
  }
  await expect(page.locator('.editor-lineas__input-cantidad')).toHaveCount(30);
  await expect(page.locator('.venta__total')).toContainText('3,600.00');

  for (const viewport of [
    { width: 1366, height: 768 },
    { width: 1600, height: 900 },
    { width: 1920, height: 1080 },
  ]) {
    await test.step(`${viewport.width}×${viewport.height}`, async () => {
      await page.setViewportSize(viewport);
      const cobrar = page.locator('.venta__registrar').getByRole('button', { name: 'Cobrar venta', exact: true });
      await expect(cobrar).toBeInViewport({ ratio: 1 });
      const medidas = await page.locator('main').evaluate((main) => ({
        pagina: document.documentElement.scrollHeight,
        ventana: window.innerHeight,
        contenido: main.scrollHeight,
        altoContenido: main.clientHeight,
      }));
      expect(medidas.pagina).toBeLessThanOrEqual(medidas.ventana);
      expect(medidas.contenido).toBeLessThanOrEqual(medidas.altoContenido);
    });
  }

  const carpeta = process.env['POS_E2E_R4B_CAPTURAS'];
  if (carpeta) {
    await mkdir(carpeta, { recursive: true });
    for (const [width, height] of [[1366, 768], [1600, 900], [1920, 1080], [375, 812]] as const) {
      await page.setViewportSize({ width, height });
      for (const tema of ['claro', 'oscuro'] as const) {
        await page.emulateMedia({ colorScheme: tema === 'claro' ? 'light' : 'dark' });
        const html = page.locator('html');
        if (tema === 'oscuro') await expect(html).toHaveClass(/nv-tema-oscuro/);
        else await expect(html).not.toHaveClass(/nv-tema-oscuro/);
        await page.screenshot({
          path: path.join(carpeta, `tpv-${width}x${height}-${tema}.png`),
          fullPage: false,
        });
      }
    }
  }
});
