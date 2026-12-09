import { expect, test } from '@playwright/test';
import { prepararSucursalMulticaja, usuarioConPermisosExtra } from '../soporte/backend';
import { iniciarSesion } from '../soporte/sesion';

const operador = 'gastos-caja@e2e.test';

test.beforeAll(() => {
  const base = 'base-gastos-caja@e2e.test';
  prepararSucursalMulticaja(base, ['Terminal Gastos'], 'Sucursal Gastos ' + Date.now());
  usuarioConPermisosExtra(base, operador, 'Gastos de prueba', ['gastos.ver', 'gastos.anular']);
});

test('registra y anula un gasto de caja y recupera el saldo esperado', async ({ page }) => {
  await iniciarSesion(page, operador);
  await page.goto('/perfil/preferencias');
  await page.getByRole('combobox', { name: 'Elegir terminal' }).selectOption({ label: 'Terminal Gastos' });
  await page.getByRole('button', { name: 'Cambiar terminal' }).click();
  await expect(page.getByText('Terminal actual: Terminal Gastos')).toBeVisible();

  await page.goto('/tpv/caja');
  await page.getByLabel('Monto de apertura').fill('100');
  await page.getByRole('button', { name: 'Abrir caja' }).click();
  await page.getByRole('link', { name: 'Registrar gasto', exact: true }).click();
  const categoria = page.getByLabel('Categoría', { exact: true });
  await expect(categoria.locator('option:checked')).toHaveText('Otros');
  await page.getByLabel('Descripción', { exact: true }).fill('Limpieza de caja');
  await page.getByLabel('Monto', { exact: true }).fill('30');
  await page.getByRole('button', { name: 'Guardar', exact: true }).click();

  await expect(page).toHaveURL(/\/tpv\/caja$/);
  await expect(page.getByText('Teórico: $70.00', { exact: true })).toBeVisible();
  await page.goto('/gastos');
  const fila = page.getByRole('row').filter({ hasText: 'Limpieza de caja' });
  await expect(fila).toContainText('Otros');
  await fila.getByRole('button', { name: 'Ver' }).click();
  await page.getByRole('button', { name: 'Anular', exact: true }).click();
  await page.getByLabel('Motivo de anulación').fill('Gasto duplicado');
  await page.getByRole('button', { name: 'Confirmar anulación' }).click();
  await expect(page.getByText('Gasto duplicado')).toBeVisible();
  await page.goto('/tpv/caja');
  await expect(page.getByText('Teórico: $100.00', { exact: true })).toBeVisible();
});
