import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { expect, test, type Page } from '@playwright/test';

import { asegurarCajaAbierta } from '../soporte/api';
import { prepararProductosMarco } from '../soporte/backend';
import { abrirCobro50f, agregarAgua50f } from '../soporte/flujo-50f';
import { iniciarSesion } from '../soporte/sesion';

const productos = Array.from({ length: 30 }, (_, indice) => `Producto carrito ${indice + 100}`);

productos[0] = 'Producto carrito 100 con nombre muy largo para revisar la lectura de una línea completa';

async function capturarCarrito(page: Page, lineas: number): Promise<void> {
  const carpeta = process.env['POS_E2E_R4D_CAPTURAS'];
  if (!carpeta) return;
  await mkdir(carpeta, { recursive: true });
  await expect(page.locator('.venta__total')).toContainText(new Intl.NumberFormat('en-US').format(lineas * 120) + '.00');
  for (const [width, height] of [[1366, 768], [1920, 1080], [375, 812]] as const) {
    await page.setViewportSize({ width, height });
    if (width === 375) await page.getByRole('button', { name: 'Abrir carrito' }).click();
    for (const tema of ['light', 'dark'] as const) {
      await page.emulateMedia({ colorScheme: tema });
      if (tema === 'dark') await expect(page.locator('html')).toHaveClass(/nv-tema-oscuro/);
      else await expect(page.locator('html')).not.toHaveClass(/nv-tema-oscuro/);
      await page.screenshot({ path: path.join(carpeta, `carrito-${lineas}-${width}-${tema}.png`), fullPage: false });
    }
    if (width === 375) await page.getByRole('button', { name: 'Cerrar carrito' }).click();
  }
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.emulateMedia({ colorScheme: 'light' });
}

test.beforeAll(() => prepararProductosMarco('vendedor@abarrotes.test', productos));

test('con treinta líneas muestra más de dos completas y abre el descuento a demanda', async ({ page }) => {
  test.setTimeout(240000);
  await page.setViewportSize({ width: 1366, height: 768 });
  await iniciarSesion(page, 'vendedor@abarrotes.test');
  await asegurarCajaAbierta(page);
  await page.goto('/tpv/venta');
  for (const [indice, producto] of productos.entries()) {
    await agregarAgua50f(page, producto);
    if (indice === 0 || indice === 4 || indice === 29) await capturarCarrito(page, indice + 1);
  }
  await expect(page.locator('.venta__total')).toContainText('3,600.00');
  const completas = await page.locator('.venta__carrito-contenido').evaluate((panel) => {
    const { top, bottom } = panel.getBoundingClientRect();
    return [...panel.querySelectorAll('tbody tr')].filter((fila) => {
      const rect = fila.getBoundingClientRect();
      return rect.height > 0 && rect.top >= top && rect.bottom <= bottom;
    }).length;
  });
  expect(completas).toBeGreaterThanOrEqual(8);
  const descuento = page.getByRole('textbox', { name: /^Descuento/ });
  await expect(descuento).toBeHidden();
  await page.getByText('Editar descuento', { exact: true }).click();
  await expect(descuento).toBeVisible();
});

for (const escenario of ['rechazo', 'supervisor'] as const) {
  test(`el descuento se puede editar con teclado y queda abierto ante ${escenario}`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: 1366, height: 768 });
    await iniciarSesion(page, 'vendedor@abarrotes.test');
    await asegurarCajaAbierta(page);
    await page.goto('/tpv/venta');
    await agregarAgua50f(page);
    const totales = page.locator('.venta__totales');
    const editar = totales.getByRole('button', { name: /Editar descuento|Descuento:.*Editar/ });
    await expect(editar).toBeVisible();
    await editar.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(editar).toBeFocused();
    await page.keyboard.press('Enter');
    const descuento = totales.getByRole('textbox', { name: /^Descuento/ });
    await expect(descuento).toBeFocused();
    await expect(editar).toHaveAttribute('aria-expanded', 'true');
    await descuento.fill('10');
    await editar.click();
    await expect(editar).toHaveAttribute('aria-expanded', 'false');
    await expect(editar).toContainText('$10.00');
    await expect(totales.getByText('Descuento manual: -$10.00', { exact: true })).toBeVisible();

    if (escenario === 'rechazo') {
      await page.route('**/api/v1/ventas', (ruta) => ruta.fulfill({
        status: 422,
        json: { message: 'El descuento fue rechazado.', errors: { descuento_manual: ['El descuento fue rechazado.'] } },
      }));
    } else {
      await page.route('**/api/v1/ventas', (ruta) => ruta.fulfill({
        status: 403,
        json: { error_code: 'supervisor_requerido', message: 'El descuento requiere autorización.', accion: 'ventas.descuento' },
      }));
    }

    await abrirCobro50f(page);
    const cobro = page.getByRole('dialog', { name: 'Cobro' });
    await cobro.getByRole('combobox', { name: /Método/ }).first().click();
    await page.getByRole('option', { name: 'Efectivo', exact: true }).click();
    const registrar = cobro.getByRole('button', { name: 'Registrar venta' });
    await expect(registrar).toBeEnabled();
    await registrar.click();
    if (escenario === 'supervisor') {
      const autorizacion = page.getByRole('dialog').filter({ hasText: 'Aplicar un descuento fuera del margen' });
      await expect(autorizacion).toBeVisible();
      await autorizacion.getByRole('button', { name: 'Cancelar', exact: true }).click();
    }
    await cobro.getByRole('button', { name: 'Cancelar', exact: true }).click();
    await expect(editar).toHaveAttribute('aria-expanded', 'true');
    await expect(descuento).toBeVisible();
    await expect(totales.getByRole('alert')).toContainText(
      escenario === 'rechazo' ? 'El descuento fue rechazado.' : 'El descuento requiere autorización.',
    );
  });
}
