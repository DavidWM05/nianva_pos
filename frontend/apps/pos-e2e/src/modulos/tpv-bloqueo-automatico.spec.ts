import { expect, test } from '@playwright/test';

import { asegurarCajaAbierta } from '../soporte/api';
import { conPinDeCaja, crearUsuarioComo } from '../soporte/backend';
import { iniciarSesion } from '../soporte/sesion';
import { prepararProductoLargoB1 } from '../soporte/tpv-b1';

const CAJERO = 'bloqueo-automatico@abarrotes.test';
const PIN = '2468';
const PRODUCTO = 'Producto del carrito de bloqueo automático';

test('el bloqueo automático permite recuperar el carrito al desbloquear con el PIN', async ({ page }) => {
  crearUsuarioComo('vendedor@abarrotes.test', CAJERO);
  conPinDeCaja(CAJERO, PIN);
  prepararProductoLargoB1(PRODUCTO, '30.00', 20);
  await page.route('**/api/v1/sesion', async (ruta) => {
    const respuesta = await ruta.fetch();
    const cuerpo = await respuesta.json();
    if (cuerpo.data?.tpv) cuerpo.data.tpv.minutos_bloqueo = 1;
    await ruta.fulfill({ response: respuesta, json: cuerpo });
  });
  await page.setViewportSize({ width: 1280, height: 900 });
  await iniciarSesion(page, CAJERO);
  await asegurarCajaAbierta(page);
  await page.clock.install();
  await page.goto('/tpv/venta');
  await page.getByRole('combobox', { name: 'Producto' }).fill(PRODUCTO);
  await page.getByRole('option', { name: PRODUCTO, exact: true }).click();
  await page.getByRole('combobox', { name: 'Variante' }).click();
  await page.getByRole('option').first().click();
  await page.getByLabel('Cantidad', { exact: true }).fill('3');
  await page.getByRole('button', { name: /Agregar línea$/ }).click();

  const cantidad = page.getByRole('spinbutton', { name: 'Cantidad de ' + PRODUCTO });
  await expect(cantidad).toHaveValue('3');
  await page.clock.fastForward(60_000);

  const bloqueo = page.getByRole('dialog', { name: 'Sesión bloqueada' });
  await expect(bloqueo).toBeVisible();
  await bloqueo.getByRole('textbox', { name: 'PIN de caja' }).focus();
  for (const digito of PIN) await page.keyboard.press(digito);
  await page.keyboard.press('Enter');

  await expect(bloqueo).toBeHidden();
  await expect(cantidad).toHaveValue('3');
});
