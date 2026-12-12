import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test } from '@playwright/test';

import { asegurarCajaAbierta } from '../soporte/api';
import { iniciarSesion } from '../soporte/sesion';

test('la barra del TPV a 375 px conserva el contexto y cabe en 72 px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await iniciarSesion(page, 'vendedor@abarrotes.test');
  await asegurarCajaAbierta(page);
  await page.goto('/tpv/venta');
  await expect(page.getByRole('heading', { name: 'Nueva venta', exact: true })).toBeVisible();

  const barra = page.locator('.espacio-venta__contexto');
  await expect(barra.getByText('Nianva POS', { exact: true })).toBeVisible();
  await expect(barra.getByText('Caja abierta', { exact: true })).toBeVisible();
  await expect(barra.getByText('Abarrotes Centro', { exact: true })).toBeVisible();
  await expect(barra.getByText('Caja principal', { exact: true })).toBeVisible();
  await expect(barra.getByRole('link', { name: 'Panel', exact: true })).toBeInViewport();
  await expect(barra.getByRole('button', { name: /Menú de usuario/ })).toBeInViewport();
  const medida = await barra.evaluate((el) => ({
    alto: el.getBoundingClientRect().height,
    ancho: el.scrollWidth,
    visible: el.clientWidth,
  }));
  expect(medida.alto).toBeLessThanOrEqual(72);
  expect(medida.ancho).toBeLessThanOrEqual(medida.visible);

  const carpeta = process.env['POS_E2E_R4B_CAPTURAS'];
  if (carpeta) {
    await mkdir(carpeta, { recursive: true });
    for (const tema of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: tema });
      if (tema === 'dark') await expect(page.locator('html')).toHaveClass(/nv-tema-oscuro/);
      else await expect(page.locator('html')).not.toHaveClass(/nv-tema-oscuro/);
      await page.screenshot({
        path: path.join(carpeta, tema === 'light' ? 'barra-375-claro.png' : 'barra-375-oscuro.png'),
        fullPage: false,
      });
    }
  }
});
