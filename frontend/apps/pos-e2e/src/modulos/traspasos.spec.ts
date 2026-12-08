import { expect, test, type Page } from '@playwright/test';
import { generarLlaveIdempotencia } from '../../../../libs/core/http/src/lib/idempotencia';

import { crearProducto } from '../soporte/api';
import { codigoTotp, crearUsuarioEnSucursal, secretoDosFactor } from '../soporte/backend';
import { abrirPantalla } from '../soporte/humo';
import { PASSWORD } from '../soporte/sesion';

// C4: un usuario envía mercancía desde su sucursal; otro, en la sucursal destino, la recibe con un
// faltante. Los dos kardex muestran el movimiento como «Traspaso».

const api = 'http://127.0.0.1:' + (process.env['POS_E2E_BACKEND_PORT'] ?? '8100') + '/api/v1';
const ADMIN = 'admin@abarrotes.test';
const RECEPTOR = 'receptor.traspasos@abarrotes.test';
const DESTINO = 'Sucursal Traspasos';

async function entrarConDosFactor(page: Page, correo: string): Promise<void> {
  await page.goto('/login');
  await page.locator('#correo').fill(correo);
  await page.locator('#password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/two-factor\/verify/);
  await page.getByLabel('Código de verificación').fill(codigoTotp(secretoDosFactor(correo)));
  await page.getByRole('button', { name: 'Verificar', exact: true }).click();
  await expect(page.locator('nucleo-pos-layout')).toBeVisible();
}

/** Un producto con una variante de código `codigo` y 10 piezas en la sucursal del usuario. */
async function prepararVariante(page: Page, codigo: string): Promise<number> {
  const producto = await crearProducto(page, 'Traspaso ' + codigo);
  const cookies = await page.context().cookies(api);
  const xsrf = cookies.find(({ name }) => name === 'XSRF-TOKEN');
  const headers = { Accept: 'application/json', Referer: page.url(), 'X-XSRF-TOKEN': decodeURIComponent(xsrf?.value ?? '') };
  const creada = await page.request.post(api + '/productos/' + producto.id + '/variantes', { headers, data: { codigo_barras: codigo } });
  expect(creada.status()).toBe(201);
  const { data: variante } = await creada.json() as { data: { id: number } };
  const entrada = await page.request.post(api + '/inventario/movimientos', {
    headers: { ...headers, 'Idempotency-Key': generarLlaveIdempotencia() },
    data: { variante_id: variante.id, tipo: 'entrada', cantidad: 10, motivo: 'ajuste' },
  });
  expect(entrada.status()).toBe(201);

  return producto.id;
}

async function verTraspasoEnKardex(page: Page, producto: number): Promise<void> {
  await abrirPantalla(page, '/inventario/productos/' + producto);
  await page.getByRole('tab', { name: 'Kardex' }).click();
  // La salida del origen y la entrada del destino.
  await expect(page.locator('nucleo-kardex-list').getByText('Traspaso', { exact: true })).toHaveCount(2);
}

test('envía desde una sucursal, la otra recibe con faltante y los dos kardex dicen Traspaso', async ({ page, browser, baseURL }) => {
  test.setTimeout(180000);
  crearUsuarioEnSucursal(ADMIN, RECEPTOR, DESTINO);
  await entrarConDosFactor(page, ADMIN);
  const codigo = 'TR' + Date.now();
  const producto = await prepararVariante(page, codigo);

  await abrirPantalla(page, '/inventario/traspasos/nuevo');
  await page.getByLabel('Destino', { exact: true }).selectOption({ label: DESTINO });
  await page.getByLabel('Código de barras', { exact: true }).fill(codigo);
  await page.getByLabel('Código de barras', { exact: true }).press('Enter');
  await expect(page.getByLabel('Variante', { exact: true })).not.toHaveValue('');
  await expect(page.getByText('Existencia en origen: 10')).toBeVisible();
  await page.getByLabel('Cantidad por enviar').fill('3');
  await page.getByRole('button', { name: 'Agregar línea' }).click();
  await expect(page.locator('ui-lineas')).toContainText('Traspaso ' + codigo);
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();

  await expect(page).toHaveURL(/\/inventario\/traspasos\/[0-9a-z]{26}$/i);
  await expect(page.locator('ui-registro-cabecera')).toContainText('En tránsito');
  const detalle = new URL(page.url()).pathname;
  await expect(page.getByRole('button', { name: 'Cancelar traspaso', exact: true })).toBeVisible();

  const contextoDestino = await browser.newContext({ baseURL });
  try {
    const destino = await contextoDestino.newPage();
    await entrarConDosFactor(destino, RECEPTOR);
    await abrirPantalla(destino, detalle);
    await destino.getByRole('button', { name: 'Recibir', exact: true }).click();
    const recibido = destino.locator('.traspaso-recepcion').getByLabel('Recibido').first();
    await expect(recibido).not.toHaveValue('');
    await recibido.fill('2');
    await expect(destino.locator('ui-alert')).toContainText('Recepción con faltante');
    await destino.getByRole('button', { name: 'Confirmar recepción' }).click();
    await destino.getByRole('dialog').getByRole('button', { name: 'Recibir', exact: true }).click();
    await expect(destino.locator('ui-registro-cabecera')).toContainText('Recibido');

    await verTraspasoEnKardex(destino, producto);
  } finally {
    await contextoDestino.close();
  }

  await verTraspasoEnKardex(page, producto);
});
