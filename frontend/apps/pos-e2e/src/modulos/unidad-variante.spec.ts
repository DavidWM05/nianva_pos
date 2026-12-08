import { expect, test } from '@playwright/test';
import { asegurarCajaAbierta } from '../soporte/api';
import { cargarExistenciaInicial } from '../soporte/backend';
import { abrirCobro50f, agregarAgua50f } from '../soporte/flujo-50f';
import { abrirPantalla } from '../soporte/humo';
import { iniciarSesion } from '../soporte/sesion';

// D5: un producto a granel se da de alta desde la pantalla (sin importar): su variante en kg
// acepta 1.25 en el TPV.
const VENDEDOR = 'vendedor@abarrotes.test';

test('da de alta un producto en kg desde la pantalla y le vende 1.25', async ({ page }) => {
  await iniciarSesion(page, VENDEDOR);
  await asegurarCajaAbierta(page);
  await abrirPantalla(page, '/inventario');
  const nombre = 'Queso a granel D5 ' + Date.now();

  await page.getByRole('button', { name: /Nuevo producto$/ }).click();
  await page.getByRole('textbox', { name: /^Nombre/ }).fill(nombre);
  await page.getByRole('textbox', { name: 'Precio de compra', exact: true }).fill('90');
  await page.getByRole('textbox', { name: 'Precio de venta', exact: true }).fill('150');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(page).toHaveURL(/\/inventario\/productos\/\d+$/);

  await page.getByRole('button', { name: /Nueva variante$/ }).click();
  const formulario = page.locator('nucleo-variante-form');
  await formulario.getByRole('combobox', { name: 'Unidad de medida' }).click();
  await page.getByRole('option', { name: /^Kilogramo \(kg\)$/ }).first().click();
  await page.getByRole('button', { name: 'Crear variante', exact: true }).click();
  await expect(formulario).toBeHidden();

  cargarExistenciaInicial(VENDEDOR, nombre, 5);

  await abrirPantalla(page, '/tpv/venta');
  await agregarAgua50f(page, nombre);
  const cantidad = page.getByRole('spinbutton', { name: 'Cantidad de ' + nombre });
  await cantidad.fill('1.25');
  await cantidad.blur();
  await expect(cantidad).toHaveValue('1.25');
  await expect(page.locator('nucleo-venta')).toContainText('$187.50');

  await abrirCobro50f(page);
  await page.locator('nucleo-lineas-pago').getByRole('combobox').first().click();
  await page.getByRole('option', { name: 'Efectivo', exact: true }).click();
  await page.getByRole('button', { name: /Registrar venta$/ }).click();
  await expect(page.getByRole('heading', { name: /Venta .* registrada/ })).toBeVisible();
});
