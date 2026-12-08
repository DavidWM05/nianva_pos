import { expect, test, type Page } from '@playwright/test';

import { asegurarCajaAbierta } from '../soporte/api';
import { codigoTotp, secretoDosFactor } from '../soporte/backend';
import { abrirCobro50f } from '../soporte/flujo-50f';
import { abrirPantalla } from '../soporte/humo';
import { PASSWORD } from '../soporte/sesion';

// D4: el alta rápida requiere inventario.crear (y la existencia, inventario.editar); el admin del
// escenario tiene los dos y entra con 2FA.
const ADMIN = 'admin@abarrotes.test';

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

test('un código desconocido en el TPV abre el alta rápida, agrega la línea y se vende', async ({ page }) => {
  test.setTimeout(120000);
  await entrarConDosFactor(page, ADMIN);
  await asegurarCajaAbierta(page);
  await abrirPantalla(page, '/tpv/venta');

  // Prefijo 75: fuera del rango 20-29 de las etiquetas de báscula (D5), que no abren el alta.
  const codigo = '75' + String(Date.now()).slice(-11);
  const nombre = 'Alta rápida D4 ' + Date.now();
  const escaner = page.locator('nucleo-buscador-linea-producto').getByLabel('Código de barras', { exact: true });
  await escaner.fill(codigo);
  await escaner.press('Enter');

  const alta = page.getByRole('dialog', { name: 'Alta rápida de producto' });
  await expect(alta).toBeVisible();
  await expect(alta.getByLabel('Código de barras', { exact: true })).toHaveValue(codigo);
  await alta.getByLabel('Nombre').fill(nombre);
  await alta.locator('ui-input-dinero[name=precio] input').fill('25');
  await alta.locator('ui-input-dinero[name=costo] input').fill('10');
  await alta.locator('ui-input-cantidad[name=existencia] input').fill('3');
  await alta.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(alta).toBeHidden();

  await expect(
    page.getByRole('cell', { name: new RegExp(nombre) }).or(page.getByRole('heading', { name: new RegExp('L.nea .*' + nombre) })).first(),
  ).toBeVisible();
  await abrirCobro50f(page);
  await page.locator('nucleo-lineas-pago').getByRole('combobox').first().click();
  await page.getByRole('option', { name: 'Efectivo', exact: true }).click();
  await page.getByRole('button', { name: /Registrar venta$/ }).click();
  await expect(page.getByRole('heading', { name: /Venta .* registrada/ })).toBeVisible();
});
