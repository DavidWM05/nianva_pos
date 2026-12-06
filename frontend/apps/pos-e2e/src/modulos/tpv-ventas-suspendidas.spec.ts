import { expect, test, type Page } from '@playwright/test';

import { asegurarCajaAbierta } from '../soporte/api';
import { abrirCobro50f } from '../soporte/flujo-50f';
import { iniciarSesion } from '../soporte/sesion';
import { prepararProductoLargoB1 } from '../soporte/tpv-b1';

const PRODUCTO = 'Producto para venta suspendida';
const VENDEDOR = 'vendedor@abarrotes.test';

async function agregar(page: Page, cantidad: number): Promise<void> {
  await page.getByRole('combobox', { name: 'Producto' }).fill(PRODUCTO);
  await page.getByRole('option', { name: PRODUCTO, exact: true }).click();
  await page.getByRole('combobox', { name: 'Variante' }).click();
  await page.getByRole('option').first().click();
  await page.getByLabel('Cantidad', { exact: true }).fill(String(cantidad));
  await page.getByRole('button', { name: /Agregar línea$/ }).click();
}

async function cobrar(page: Page): Promise<void> {
  await abrirCobro50f(page);
  const pagos = page.locator('nucleo-lineas-pago');
  await pagos.getByRole('combobox').first().click();
  await page.getByRole('option', { name: 'Efectivo', exact: true }).click();
  const registro = page.getByRole('button', { name: 'Registrar venta', exact: true });
  await expect(registro).toBeEnabled();
  await registro.click();
  await expect(page.getByRole('heading', { name: /Venta .* registrada/ })).toBeVisible();
}

test('suspende un carrito, cobra otra venta y retoma el primero con su cotización actual', async ({ page }) => {
  prepararProductoLargoB1(PRODUCTO, '30.00', 20);
  await page.setViewportSize({ width: 1280, height: 900 });
  await iniciarSesion(page, VENDEDOR);
  await asegurarCajaAbierta(page);
  await page.goto('/tpv/venta');

  await agregar(page, 3);
  await page.getByRole('button', { name: 'Suspender', exact: true }).click();
  const suspension = page.getByRole('dialog', { name: 'Suspender venta' });
  await suspension.getByLabel('Etiqueta (opcional)').fill('Pedido de mostrador');
  await suspension.getByRole('button', { name: 'Suspender', exact: true }).click();
  await expect(suspension).toBeHidden();

  await agregar(page, 1);
  await cobrar(page);
  await page.getByRole('button', { name: 'Nueva venta', exact: true }).click();

  await page.getByRole('button', { name: /^Suspendidas/ }).click();
  const panel = page.getByRole('dialog', { name: 'Ventas suspendidas' });
  const fila = panel.getByRole('listitem').filter({ hasText: 'Pedido de mostrador' });
  await expect(fila).toContainText('$90.00');
  await fila.getByRole('button', { name: 'Retomar' }).click();
  await expect(panel).toBeHidden();
  await expect(page.getByRole('spinbutton', { name: 'Cantidad de ' + PRODUCTO })).toHaveValue('3');
  await cobrar(page);
  await page.getByRole('button', { name: 'Nueva venta', exact: true }).click();
  await page.getByRole('button', { name: /^Suspendidas/ }).click();
  await expect(panel.getByText('Pedido de mostrador', { exact: true })).toHaveCount(0);
});
