import { expect, test, type Page } from '@playwright/test';

import { asegurarCajaAbierta } from '../soporte/api';
import { abrirCobro50f, agregarAgua50f } from '../soporte/flujo-50f';
import { abrirPantalla } from '../soporte/humo';
import { abrirProductoPorNombre } from '../soporte/producto-en-inventario';
import { iniciarSesion } from '../soporte/sesion';
import { prepararProductoLargoB1 } from '../soporte/tpv-b1';

async function activarLotes(page: Page, producto: string): Promise<void> {
  page.setDefaultTimeout(15_000);
  prepararProductoLargoB1(producto, '10.00', 0);
  await iniciarSesion(page, 'vendedor@abarrotes.test');
  await asegurarCajaAbierta(page);
  await abrirProductoPorNombre(page, producto);
  await page.locator('ui-registro ui-form-actions').getByRole('button', { name: 'Editar', exact: true }).click();
  await page.getByRole('switch', { name: 'Maneja lotes y caducidad' }).check();
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Lotes' })).toBeVisible();
}

async function comprarLote(page: Page, codigo: string, fecha: string): Promise<void> {
  await page.getByRole('button', { name: 'Registrar compra', exact: true }).click();
  const compra = page.locator('nucleo-compra-form');
  const proveedor = compra.getByRole('combobox', { name: 'Proveedor', exact: true });
  await proveedor.click();
  await page.getByRole('option', { name: 'Proveedor Abarrotes del Campo', exact: true }).click();
  await expect(proveedor).toHaveText('Proveedor Abarrotes del Campo');
  await compra.getByRole('textbox', { name: /^Cantidad/ }).fill('2');
  await compra.getByRole('textbox', { name: /^Precio de compra/ }).fill('5');
  await compra.getByLabel('Lote', { exact: true }).fill(codigo);
  await compra.locator('input[type=date]').fill(fecha);
  await compra.getByRole('button', { name: 'Registrar compra', exact: true }).click();
  await expect(compra).toBeHidden();
}

async function cobrar(page: Page, producto: string): Promise<void> {
  await abrirPantalla(page, '/tpv/venta');
  await agregarAgua50f(page, producto);
  await abrirCobro50f(page);
  await page.locator('nucleo-lineas-pago').getByRole('combobox').first().click();
  await page.getByRole('option', { name: 'Efectivo', exact: true }).click();
  await page.getByRole('button', { name: /Registrar venta$/ }).click();
}

test('vende el lote de caducidad más próxima y muestra el saldo restante', async ({ page }) => {
  const producto = 'Producto lotes vigentes E2E';
  await activarLotes(page, producto);
  await comprarLote(page, 'LOTE-TARDE', '2099-11-20');
  await comprarLote(page, 'LOTE-PRIMERO', '2099-11-10');
  await cobrar(page, producto);
  await expect(page.getByRole('heading', { name: /Venta .* registrada/ })).toBeVisible();
  await abrirPantalla(page, '/inventario/lotes');
  const tabla = page.locator('nucleo-lotes-listado');
  await expect(tabla.getByRole('row').filter({ hasText: 'LOTE-PRIMERO' }).locator('.mat-column-cantidad')).toHaveText('1');
  await expect(tabla.getByRole('row').filter({ hasText: 'LOTE-TARDE' }).locator('.mat-column-cantidad')).toHaveText('2');
});

test('el cobro informa que la existencia caducada no se puede vender', async ({ page }) => {
  const producto = 'Producto lote caducado E2E';
  await activarLotes(page, producto);
  await comprarLote(page, 'LOTE-CADUCADO', '2020-01-01');
  const respuesta = page.waitForResponse(r => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v1/ventas');
  await cobrar(page, producto);
  expect(await (await respuesta).json()).toMatchObject({ error_code: 'stock_caducado' });
  await expect(page.getByText('La existencia vigente no alcanza.', { exact: false })).toBeVisible();
});
