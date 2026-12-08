import { expect, test } from '@playwright/test';

import { prepararSucursalMulticaja, usuarioConPermisosExtra } from '../soporte/backend';
import { abrirCobro50f } from '../soporte/flujo-50f';
import { iniciarSesion } from '../soporte/sesion';

const operador = 'movimientos-efectivo@e2e.test';

test.beforeAll(() => {
  const base = 'base-movimientos-efectivo@e2e.test';
  prepararSucursalMulticaja(base, ['Terminal Efectivo'], 'Sucursal Efectivo ' + Date.now());
  usuarioConPermisosExtra(base, operador, 'Caja de prueba', ['caja.retirar']);
});

test('descuenta el retiro del esperado al cerrar después de una venta en efectivo', async ({ page }) => {
  await iniciarSesion(page, operador);
  await page.goto('/perfil/preferencias');
  await page.getByRole('combobox', { name: 'Elegir terminal' }).selectOption({ label: 'Terminal Efectivo' });
  await page.getByRole('button', { name: 'Cambiar terminal' }).click();
  await expect(page.getByText('Terminal actual: Terminal Efectivo')).toBeVisible();

  await page.goto('/tpv/caja');
  await page.getByLabel('Monto de apertura').fill('100');
  await page.getByRole('button', { name: 'Abrir caja' }).click();
  await expect(page.getByRole('heading', { name: 'Caja abierta', exact: true })).toBeVisible();

  await page.goto('/tpv/venta');
  const opciones = page.locator('nucleo-entidad-selector').filter({ has: page.getByText('Producto', { exact: true }) }).getByRole('combobox');
  await opciones.first().fill('Agua 1L');
  await page.getByRole('option', { name: 'Agua 1L', exact: true }).click();
  await expect(opciones).toHaveCount(2);
  await opciones.nth(1).click();
  await page.getByRole('option').first().click();
  await page.getByRole('button', { name: /Agregar línea$/ }).click();
  const total = page.locator('.venta__total');
  await expect(total).toContainText(/\$[1-9]/);
  const importe = Number((await total.innerText()).replace(/[^0-9.]/g, ''));
  await abrirCobro50f(page);
  const pagos = page.locator('nucleo-lineas-pago');
  await pagos.getByRole('combobox').first().click();
  await page.getByRole('option', { name: 'Efectivo', exact: true }).click();
  await pagos.getByPlaceholder('Monto', { exact: true }).first().fill(importe.toFixed(2));
  await page.getByRole('button', { name: /Registrar venta$/ }).click();
  await expect(page.getByRole('heading', { name: /Venta .* registrada/ })).toBeVisible();

  await page.goto('/tpv/caja');
  await page.getByRole('button', { name: 'Retiro', exact: true }).click();
  const retiro = page.getByRole('dialog', { name: 'Retiro de efectivo' });
  await retiro.getByLabel('Monto').fill('25');
  await retiro.getByLabel('Motivo').fill('Resguardo');
  await retiro.getByRole('button', { name: 'Guardar', exact: true }).click();
  const registrado = page.getByRole('dialog', { name: 'Movimiento registrado' });
  await expect(registrado.getByRole('button', { name: 'Imprimir comprobante' })).toBeVisible();
  await registrado.getByRole('button', { name: 'Listo', exact: true }).click();
  const esperado = (100 + importe - 25).toFixed(2);
  await expect(page.getByText('Teórico: $' + esperado, { exact: true })).toBeVisible();
  const conteos = page.getByLabel(/^Contado ·/);
  for (const campo of await conteos.all()) await campo.fill('0');
  await page.getByLabel('Contado · Efectivo', { exact: true }).fill(esperado);
  await page.getByRole('button', { name: 'Cerrar caja', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Caja cerrada', exact: true })).toBeVisible();
  await expect(page.getByText('$' + esperado, { exact: true }).first()).toBeVisible();
});
