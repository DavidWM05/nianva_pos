import { expect, test, type Page } from '@playwright/test';
import { generarLlaveIdempotencia } from '../../../../libs/core/http/src/lib/idempotencia';

import { crearProducto } from '../soporte/api';
import { abrirPantalla } from '../soporte/humo';
import { codigoTotp, secretoDosFactor } from '../soporte/backend';
import { PASSWORD } from '../soporte/sesion';

const api = 'http://127.0.0.1:' + (process.env['POS_E2E_BACKEND_PORT'] ?? '8100') + '/api/v1';

async function prepararVariante(page: Page, codigo: string): Promise<{ producto: number; variante: number }> {
  const producto = await crearProducto(page, 'Conteo físico ' + codigo);
  const cookies = await page.context().cookies(api);
  const xsrf = cookies.find(({ name }) => name === 'XSRF-TOKEN');
  const headers = { Accept: 'application/json', Referer: page.url(), 'X-XSRF-TOKEN': decodeURIComponent(xsrf?.value ?? '') };
  const creada = await page.request.post(api + '/productos/' + producto.id + '/variantes', {
    headers, data: { codigo_barras: codigo },
  });
  expect(creada.status()).toBe(201);
  const { data: variante } = await creada.json() as { data: { id: number } };
  const entrada = await page.request.post(api + '/inventario/movimientos', {
    headers: { ...headers, 'Idempotency-Key': generarLlaveIdempotencia() },
    data: { variante_id: variante.id, tipo: 'entrada', cantidad: 10, motivo: 'ajuste' },
  });
  expect(entrada.status()).toBe(201);
  return { producto: producto.id, variante: variante.id };
}

async function capturar(page: Page, codigo: string, varianteId: number, cantidad: string): Promise<void> {
  await page.getByLabel('Código de barras', { exact: true }).fill(codigo);
  await page.getByLabel('Código de barras', { exact: true }).press('Enter');
  const variante = page.getByLabel('Variante', { exact: true });
  await expect(variante).toHaveValue(new RegExp('^\\d+: ' + varianteId + '$'));
  await expect(page.getByRole('button', { name: 'Capturar línea' })).toBeEnabled();
  await page.getByLabel('Cantidad contada').fill(cantidad);
  await page.getByLabel('Cantidad contada').press('Enter');
}

test('aplica un sobrante y un faltante capturados por código y registra Conteo en el kardex', async ({ page }) => {
  const correo = 'admin@abarrotes.test';
  await page.goto('/login');
  await page.locator('#correo').fill(correo);
  await page.locator('#password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/two-factor\/verify/);
  await page.getByLabel('Código de verificación').fill(codigoTotp(secretoDosFactor(correo)));
  await page.getByRole('button', { name: 'Verificar', exact: true }).click();
  await expect(page.locator('nucleo-pos-layout')).toBeVisible();
  const sufijo = String(Date.now());
  const positivo = 'C1' + sufijo;
  const negativo = 'C2' + sufijo;
  const primero = await prepararVariante(page, positivo);
  const segundo = await prepararVariante(page, negativo);

  await abrirPantalla(page, '/inventario/conteos/nuevo');
  await page.getByLabel('Alcance', { exact: true }).selectOption('productos');
  const productos = page.getByRole('combobox', { name: 'Producto', exact: true });
  for (const codigo of [positivo, negativo]) {
    await productos.fill('Conteo físico ' + codigo);
    await page.getByRole('option', { name: 'Conteo físico ' + codigo, exact: true }).click();
    await expect(page.getByRole('button', { name: 'Quitar Conteo físico ' + codigo })).toBeVisible();
  }
  await page.getByRole('button', { name: 'Crear conteo', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Captura rápida' })).toBeVisible();

  await capturar(page, positivo, primero.variante, '12');
  await expect(page.getByRole('tabpanel', { name: 'Líneas capturadas' })).toContainText('Contado 12');
  await capturar(page, negativo, segundo.variante, '8');
  await expect(page.getByRole('tabpanel', { name: 'Líneas capturadas' })).toContainText('Contado 8');

  await page.getByRole('button', { name: 'Revisar y aplicar' }).click();
  await expect(page.getByRole('heading', { name: 'Resumen de diferencias' })).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Resumen del ajuste' })).toBeVisible();

  await abrirPantalla(page, '/inventario/productos/' + primero.producto);
  await page.getByRole('tab', { name: 'Kardex' }).click();
  await expect(page.locator('nucleo-kardex-list').getByText('Conteo', { exact: true })).toBeVisible();
});
