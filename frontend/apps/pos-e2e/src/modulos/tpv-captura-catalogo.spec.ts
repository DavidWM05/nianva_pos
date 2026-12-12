import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

import { asegurarCajaAbierta } from '../soporte/api';
import { iniciarSesion } from '../soporte/sesion';

async function capturarVista(page: Page, vista: string): Promise<void> {
  const carpeta = process.env['POS_E2E_R4C_CAPTURAS'];
  if (!carpeta) return;
  await mkdir(carpeta, { recursive: true });
  for (const [width, height] of [[1366, 768], [1920, 1080], [375, 812]] as const) {
    await page.setViewportSize({ width, height });
    for (const tema of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: tema });
      const html = page.locator('html');
      if (tema === 'dark') await expect(html).toHaveClass(/nv-tema-oscuro/);
      else await expect(html).not.toHaveClass(/nv-tema-oscuro/);
      await page.screenshot({ path: path.join(carpeta, `${vista}-${width}-${tema}.png`), fullPage: false });
    }
  }
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.emulateMedia({ colorScheme: 'light' });
}

test('el TPV alinea la captura, permite elegir las tres vistas y conserva los precios visibles', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await iniciarSesion(page, 'vendedor@abarrotes.test');
  await asegurarCajaAbierta(page);
  await page.goto('/tpv/venta');

  const puntos = await Promise.all([
    page.getByLabel('Código de barras', { exact: true }).boundingBox(),
    page.getByRole('combobox', { name: 'Producto', exact: true }).locator('xpath=ancestor::mat-form-field').boundingBox(),
    page.getByRole('spinbutton', { name: 'Cantidad', exact: true }).boundingBox(),
    page.getByRole('button', { name: 'Agregar línea', exact: true }).boundingBox(),
  ]);
  expect(puntos.every((punto) => punto !== null)).toBeTruthy();
  const alturas = puntos.map((punto) => punto!.height);
  expect(Math.max(...alturas) - Math.min(...alturas), JSON.stringify(puntos)).toBeLessThanOrEqual(2);
  const centros = puntos.map((punto) => punto!.y + punto!.height / 2);
  expect(Math.max(...centros) - Math.min(...centros)).toBeLessThanOrEqual(10);

  const buscador = page.getByRole('combobox', { name: 'Producto', exact: true });
  await buscador.focus();
  await expect(buscador).toHaveCSS('outline-style', 'none');

  await page.getByRole('button', { name: 'Aumentar cantidad' }).click();
  const cantidad = page.getByRole('spinbutton', { name: 'Cantidad', exact: true });
  await expect(cantidad).toHaveValue('2');
  await page.getByRole('button', { name: 'Disminuir cantidad' }).click();
  await expect(cantidad).toHaveValue('1');

  const vistas = page.getByRole('radiogroup', { name: 'Vista del catálogo' });
  await expect(vistas.getByText('Cuadrícula', { exact: true })).toBeVisible();
  const producto = page.getByRole('gridcell', { name: /Agua 1L/ });
  await expect(producto).toBeVisible();
  const precio = producto.getByText('$18.00', { exact: true });
  expect(await precio.evaluate((el) => el.getBoundingClientRect().right))
    .toBeLessThanOrEqual(await producto.evaluate((el) => el.getBoundingClientRect().right));

  await capturarVista(page, 'cuadricula');
  await vistas.getByText('Lista', { exact: true }).click();
  await expect(page.getByRole('grid', { name: 'Productos del catálogo' })).toBeVisible();
  const altoFila = await producto.evaluate((el) => el.closest('[role="row"]')!.getBoundingClientRect().height);
  expect(altoFila).toBeGreaterThanOrEqual(44);
  expect(altoFila).toBeLessThanOrEqual(52);
  await capturarVista(page, 'lista');
  await vistas.getByText('Express', { exact: true }).click();
  await expect(page.getByRole('grid', { name: 'Captura express' })).toBeVisible();
  await capturarVista(page, 'express');
});
