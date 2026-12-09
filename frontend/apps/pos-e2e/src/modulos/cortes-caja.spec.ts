import { expect, test } from '@playwright/test';
import { prepararSucursalMulticaja, usuarioConPermisosExtra } from '../soporte/backend';
import { abrirCobro50f } from '../soporte/flujo-50f';
import { iniciarSesion } from '../soporte/sesion';

const operador = 'cortes-caja@e2e.test';

test.beforeAll(() => {
  const base = 'base-cortes-caja@e2e.test';
  prepararSucursalMulticaja(base, ['Terminal Cortes'], 'Sucursal Cortes ' + Date.now());
  usuarioConPermisosExtra(base, operador, 'Conciliar cortes de prueba', ['caja.conciliar']);
});

test('concilia un cobro con tarjeta y el corte sale de Por conciliar', async ({ page }) => {
  await iniciarSesion(page, operador);
  await page.goto('/perfil/preferencias');
  await page.getByRole('combobox', { name: 'Elegir terminal' }).selectOption({ label: 'Terminal Cortes' });
  await page.getByRole('button', { name: 'Cambiar terminal' }).click();
  await expect(page.getByText('Terminal actual: Terminal Cortes')).toBeVisible();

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
  const importe = Number((await total.innerText()).replace(/[^0-9.]/g, '')).toFixed(2);

  await abrirCobro50f(page);
  const pagos = page.locator('nucleo-lineas-pago');
  await pagos.getByRole('combobox').first().click();
  const tarjeta = page.getByRole('option', { name: /Tarjeta/ }).first();
  const nombreTarjeta = (await tarjeta.innerText()).trim();
  await tarjeta.click();
  await pagos.getByPlaceholder('Monto', { exact: true }).first().fill(importe);
  await page.getByRole('button', { name: /Registrar venta$/ }).click();
  await expect(page.getByRole('heading', { name: /Venta .* registrada/ })).toBeVisible();

  await page.goto('/tpv/caja');
  for (const campo of await page.getByLabel(/^Contado ·/).all()) await campo.fill('0');
  await page.getByLabel('Contado · Efectivo', { exact: true }).fill('100');
  await page.getByLabel('Contado · ' + nombreTarjeta, { exact: true }).fill(importe);
  await page.getByRole('button', { name: 'Cerrar caja', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Caja cerrada', exact: true })).toBeVisible();

  await page.goto('/tpv/cortes');
  const filtro = page.getByRole('button', { name: 'Por conciliar', exact: true });
  await filtro.click();
  const fila = page.getByRole('row').filter({ hasText: 'Terminal Cortes' });
  await expect(fila).toHaveCount(1);
  await fila.getByRole('button', { name: 'Ver' }).click();
  await page.getByRole('button', { name: 'Conciliar ' + nombreTarjeta, exact: true }).click();
  const modal = page.getByRole('dialog', { name: 'Conciliar ' + nombreTarjeta });
  await modal.getByLabel('Monto confirmado').fill(importe);
  await modal.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect(modal).not.toBeVisible();
  await page.goto('/tpv/cortes?filtro_por_conciliar=1');
  await expect(page.getByText('No hay cortes que coincidan con la búsqueda.')).toBeVisible();
  await expect(fila).toHaveCount(0);
});
