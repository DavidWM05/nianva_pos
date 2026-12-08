import { expect, test } from '@playwright/test';

import { crearProducto } from '../soporte/api';
import { codigoTotp, secretoDosFactor } from '../soporte/backend';
import { abrirPantalla } from '../soporte/humo';
import { PASSWORD } from '../soporte/sesion';

test('prepara tres etiquetas desde una compra recién registrada', async ({ page }) => {
  const correo = 'admin@abarrotes.test';
  await page.goto('/login');
  await page.locator('#correo').fill(correo);
  await page.locator('#password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/two-factor\/verify/);
  await page.getByLabel('Código de verificación').fill(codigoTotp(secretoDosFactor(correo)));
  await page.getByRole('button', { name: 'Verificar', exact: true }).click();
  await expect(page.locator('nucleo-pos-layout')).toBeVisible();

  const nombre = 'Etiqueta de compra ' + Date.now();
  const producto = await crearProducto(page, nombre);
  const api = 'http://127.0.0.1:' + (process.env['POS_E2E_BACKEND_PORT'] ?? '8100') + '/api/v1';
  const xsrf = (await page.context().cookies(api)).find(({ name }) => name === 'XSRF-TOKEN');
  const codigo = 'ET-' + Date.now();
  const variante = await page.request.post(api + '/productos/' + producto.id + '/variantes', {
    headers: { Accept: 'application/json', Referer: page.url(), 'X-XSRF-TOKEN': decodeURIComponent(xsrf?.value ?? '') },
    data: { codigo_barras: codigo },
  });
  expect(variante.status()).toBe(201);

  await abrirPantalla(page, '/inventario/productos/' + producto.id);
  await page.getByRole('button', { name: 'Registrar compra', exact: true }).click();
  const compra = page.locator('nucleo-compra-form');
  await page.getByRole('button', { name: 'Nuevo proveedor', exact: true }).click();
  const proveedor = 'Proveedor de ' + codigo;
  await page.locator('nucleo-proveedor-form').getByRole('textbox', { name: /^Razón social/ }).fill(proveedor);
  await page.getByRole('button', { name: 'Crear proveedor', exact: true }).click();
  await expect(page.locator('nucleo-proveedor-form')).toBeHidden();
  await compra.getByRole('combobox', { name: 'Proveedor', exact: true }).click();
  await page.getByRole('option', { name: proveedor, exact: true }).click();
  await compra.getByRole('textbox', { name: /^Cantidad/ }).fill('3');
  await compra.getByRole('textbox', { name: /^Precio de compra/ }).fill('5');
  await compra.getByRole('button', { name: 'Registrar compra', exact: true }).click();
  await expect(compra).toBeHidden();

  await page.getByRole('button', { name: 'Imprimir etiquetas' }).click();
  await expect(page).toHaveURL(/\/inventario\/etiquetas$/);
  const vista = page.locator('ui-etiquetas article');
  await expect(vista).toHaveCount(3);
  await expect(vista.first()).toContainText(nombre);
  await expect(vista.first().locator('svg text')).toHaveText(codigo);
});
