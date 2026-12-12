import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

import { asegurarCajaAbierta } from '../soporte/api';
import { abrirCobro50f, agregarAgua50f, pagarMixto50f } from '../soporte/flujo-50f';
import { iniciarSesion } from '../soporte/sesion';

async function capturar(page: Page, nombre: string): Promise<void> {
  const carpeta = process.env['POS_E2E_R4E_CAPTURAS'];
  if (!carpeta) return;
  await mkdir(carpeta, { recursive: true });
  const ancho = page.viewportSize()?.width;
  for (const tema of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme: tema });
    if (tema === 'dark') await expect(page.locator('html')).toHaveClass(/nv-tema-oscuro/);
    else await expect(page.locator('html')).not.toHaveClass(/nv-tema-oscuro/);
    await expect(page.locator('.cdk-overlay-container [role="listbox"]')).toHaveCount(0);
    await page.locator('[role="dialog"]').last().evaluate(async (el) => {
      await Promise.all(el.getAnimations({ subtree: true }).map((animacion) => animacion.finished.catch(() => undefined)));
    });
    await page.screenshot({ path: path.join(carpeta, `${nombre}-${ancho}-${tema}.png`), fullPage: false });
  }
  await page.emulateMedia({ colorScheme: 'light' });
}

test('el cobro mixto mantiene Pagado y el cambio separado a la vista', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await iniciarSesion(page, 'vendedor@abarrotes.test');
  await asegurarCajaAbierta(page);
  await page.goto('/tpv/venta');
  await agregarAgua50f(page);
  await expect(page.locator('.venta__total')).toContainText('$18.00');
  await abrirCobro50f(page);
  await pagarMixto50f(page, '9');

  const cobro = page.getByRole('dialog', { name: 'Cobro' });
  const primeraFila = cobro.locator('.lineas-pago__linea').first();
  const campos = await primeraFila.locator('ui-campo').evaluateAll((elementos) =>
    elementos.map((elemento) => elemento.getBoundingClientRect().bottom));
  expect(Math.abs(campos[0] - campos[1])).toBeLessThanOrEqual(5);
  const resumen = cobro.locator('.venta__cobro-resumen');
  await expect(resumen.getByText('Pagado', { exact: true })).toBeVisible();
  await expect(resumen).toContainText('$18.00');
  const efectivo = cobro.locator('.venta__cobro-efectivo');
  const recibido = efectivo.getByRole('textbox', { name: 'Efectivo recibido' });
  await recibido.fill('20');
  const cambio = efectivo.getByText('$11.00', { exact: true });
  await expect(cambio).toBeInViewport({ ratio: 1 });
  await capturar(page, 'cobro-cambio');

  await page.setViewportSize({ width: 375, height: 812 });
  await expect(cambio).toBeInViewport({ ratio: 1 });
  await capturar(page, 'cobro-cambio');
  await recibido.fill('5');
  await expect(efectivo.getByText('Falta', { exact: true })).toBeInViewport({ ratio: 1 });
  await expect(efectivo.getByText('$4.00', { exact: true })).toBeInViewport({ ratio: 1 });
  await expect(efectivo).not.toContainText('-$');
  await capturar(page, 'cobro-insuficiente');
  await page.setViewportSize({ width: 1366, height: 768 });
  await expect(efectivo.getByText('Falta', { exact: true })).toBeInViewport({ ratio: 1 });
  await capturar(page, 'cobro-insuficiente');
});

test('las suspendidas muestran una tarjeta con las acciones de retomar y descartar', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await iniciarSesion(page, 'vendedor@abarrotes.test');
  await asegurarCajaAbierta(page);
  await page.goto('/tpv/venta');
  await agregarAgua50f(page);
  await page.getByRole('button', { name: 'Suspender', exact: true }).click();
  const suspension = page.getByRole('dialog', { name: 'Suspender venta' });
  await suspension.getByRole('textbox', { name: 'Etiqueta (opcional)' }).fill('Venta para revisar');
  await suspension.getByRole('button', { name: 'Suspender', exact: true }).click();
  await expect(suspension).toBeHidden();
  await page.getByRole('button', { name: /^Suspendidas/ }).click();
  const dialogo = page.getByRole('dialog', { name: 'Ventas suspendidas' });
  const tarjeta = dialogo.locator('.venta__suspendida').filter({ hasText: 'Venta para revisar' });
  await expect(tarjeta.getByText('Venta para revisar')).toBeVisible();
  await expect(tarjeta.getByText(/^Total actual:/)).toBeVisible();
  await expect(tarjeta.getByRole('button', { name: 'Descartar' })).toHaveClass(/nv-boton--peligro/);
  await capturar(page, 'suspendidas');
  await page.setViewportSize({ width: 375, height: 812 });
  await capturar(page, 'suspendidas');
  await tarjeta.getByRole('button', { name: 'Retomar' }).click();
  await expect(page.locator('.venta__total')).toContainText('$18.00');
});

test('la consulta destaca el resultado y agrega el producto con su acción de siempre', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await iniciarSesion(page, 'vendedor@abarrotes.test');
  await asegurarCajaAbierta(page);
  await page.goto('/tpv/venta');
  await page.getByRole('button', { name: 'Consulta de precio', exact: true }).click();
  const dialogo = page.getByRole('dialog', { name: 'Consulta de precio' });
  await dialogo.getByRole('combobox', { name: 'Producto', exact: true }).fill('Agua 1L');
  await page.getByRole('option', { name: 'Agua 1L', exact: true }).click();
  await dialogo.getByRole('combobox', { name: 'Variante', exact: true }).click();
  await page.getByRole('option').first().click();
  const resultado = dialogo.locator('.consulta-precio__resultado');
  await expect(resultado).toContainText('$18.00');
  await expect(resultado).toContainText('Unidad');
  await capturar(page, 'consulta-precio');
  await page.setViewportSize({ width: 375, height: 812 });
  await capturar(page, 'consulta-precio');
  await page.setViewportSize({ width: 1366, height: 768 });
  await dialogo.getByRole('button', { name: 'Agregar a la venta' }).click();
  await expect(page.locator('.venta__total')).toContainText('$18.00');
});
