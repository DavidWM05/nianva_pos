import { expect, test } from '@playwright/test';
import { asegurarCajaAbierta } from '../soporte/api';
import { abrirCobro50f, agregarAgua50f } from '../soporte/flujo-50f';
import { abrirPantalla } from '../soporte/humo';
import { iniciarSesion } from '../soporte/sesion';

test('crea un servicio y lo vende junto a un producto inventariable', async ({ page }) => {
  await iniciarSesion(page, 'vendedor@abarrotes.test');
  await asegurarCajaAbierta(page);
  await abrirPantalla(page, '/inventario');
  const nombre = 'Copias D1 ' + Date.now();

  await page.getByRole('button', { name: /Nuevo producto$/ }).click();
  await page.getByRole('textbox', { name: /^Nombre/ }).fill(nombre);
  await page.getByRole('combobox', { name: 'Tipo', exact: true }).selectOption('servicio');
  await expect(page.getByRole('switch', { name: 'Maneja lotes y caducidad' })).toHaveCount(0);
  await page.getByRole('textbox', { name: 'Precio de compra', exact: true }).fill('5');
  await page.getByRole('textbox', { name: 'Precio de venta', exact: true }).fill('10');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page).toHaveURL(/\/inventario\/productos\/\d+$/);
  await page.getByRole('button', { name: /Nueva variante$/ }).click();
  await page.getByRole('button', { name: 'Crear variante', exact: true }).click();
  await expect(page.locator('nucleo-variante-form')).toBeHidden();

  await abrirPantalla(page, '/tpv/venta');
  await agregarAgua50f(page, nombre);
  await agregarAgua50f(page);
  await abrirCobro50f(page);
  await page.locator('nucleo-lineas-pago').getByRole('combobox').first().click();
  await page.getByRole('option', { name: 'Efectivo', exact: true }).click();
  await page.getByRole('button', { name: /Registrar venta$/ }).click();
  await expect(page.getByRole('heading', { name: /Venta .* registrada/ })).toBeVisible();
});
