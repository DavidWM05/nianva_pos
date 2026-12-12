import { expect, test } from '@playwright/test';

import { asegurarCajaAbierta } from '../soporte/api';
import { crearSupervisor, crearUsuarioComo, prepararCreditoE2e } from '../soporte/backend';
import { abrirCobro50f } from '../soporte/flujo-50f';
import { iniciarSesion } from '../soporte/sesion';
import { autorizarComoSupervisora, dialogoSupervisor, PIN_SUPERVISORA } from '../soporte/supervisor';
import { prepararProductoLargoB1 } from '../soporte/tpv-b1';

const BASE = 'vendedor@abarrotes.test';
const CAJERO = 'credito-cajero@abarrotes.test';
const SUPERVISORA = 'credito-supervisora@abarrotes.test';
const NOMBRE = 'Supervisora Crédito E2E';
const CLIENTE = 'Cliente de crédito E2E';
const PRODUCTO = 'Producto para crédito E2E';

test('cobra el anticipo, autoriza descuento y crédito por separado y publica la cuenta por cobrar', async ({ page }) => {
  crearUsuarioComo(BASE, CAJERO);
  crearSupervisor(BASE, SUPERVISORA, NOMBRE, PIN_SUPERVISORA);
  prepararCreditoE2e(CAJERO, SUPERVISORA, CLIENTE);
  prepararProductoLargoB1(PRODUCTO, '100.00', 20);
  await page.setViewportSize({ width: 1280, height: 900 });
  await iniciarSesion(page, CAJERO);
  await asegurarCajaAbierta(page);
  await page.goto('/tpv/venta');

  await page.getByRole('combobox', { name: 'Cliente' }).fill(CLIENTE);
  await page.getByRole('option', { name: CLIENTE, exact: true }).click();
  await page.getByRole('combobox', { name: 'Producto' }).fill(PRODUCTO);
  await page.getByRole('option', { name: PRODUCTO, exact: true }).click();
  await page.getByRole('combobox', { name: 'Variante' }).click();
  await page.getByRole('option').first().click();
  await page.getByRole('button', { name: /Agregar línea$/ }).click();
  await page.getByRole('button', { name: 'Editar descuento', exact: true }).click();
  await page.getByRole('textbox', { name: /^Descuento/ }).fill('10');

  await abrirCobro50f(page);
  const cobro = page.getByRole('dialog', { name: 'Cobro' });
  await cobro.getByRole('button', { name: 'A crédito', exact: true }).click();
  await expect(cobro.getByText('Crédito disponible: $20.00', { exact: true })).toBeVisible();
  await cobro.getByRole('textbox', { name: 'Anticipo (opcional)' }).fill('30');
  await cobro.locator('nucleo-lineas-pago').getByRole('combobox').first().click();
  await page.getByRole('option', { name: 'Efectivo', exact: true }).click();
  await expect(cobro.getByText('Saldo a crédito: $60.00', { exact: true })).toBeVisible();
  await cobro.getByRole('button', { name: 'Registrar venta', exact: true }).click();
  await expect(dialogoSupervisor(page)).toContainText('Aplicar un descuento fuera del margen');
  expect(await autorizarComoSupervisora(page, PIN_SUPERVISORA, NOMBRE)).toBe(201);
  await expect(dialogoSupervisor(page)).toContainText('Autorizar el crédito de esta venta');
  expect(await autorizarComoSupervisora(page, PIN_SUPERVISORA, NOMBRE)).toBe(201);
  await expect(page.getByRole('heading', { name: /Venta .* registrada/ })).toBeVisible();

  await page.goto('/cuentas-cobrar');
  await expect(page.getByRole('row').filter({ hasText: CLIENTE })).toContainText('$60.00');
});
