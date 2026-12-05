import { capturarPantalla50f } from './capturas-50f';
import { expect, type Page } from '@playwright/test';

export async function elegirCliente50f(page: Page): Promise<void> {
  const selector = page
    .locator('nucleo-entidad-selector')
    .filter({
      has: page.getByText(/^Cliente(?: \(opcional\))?$/, { exact: true }),
    });
  await selector.getByRole('combobox').fill('Cliente Abarrotes 1');
  await page
    .getByRole('option', { name: 'Cliente Abarrotes 1', exact: true })
    .click();
}

export async function agregarAgua50f(page: Page, producto = 'Agua 1L'): Promise<void> {
  const selector = page
    .locator('nucleo-entidad-selector')
    .filter({ has: page.getByText('Producto', { exact: true }) });
  await selector.locator('input[role=combobox]').fill(producto);
  await page.getByRole('option', { name: producto, exact: true }).click();
  await expect(selector.getByRole('combobox')).toHaveCount(2);
  await selector.getByRole('combobox').nth(1).click();
  await page.getByRole('option').first().click();
  await page.getByRole('button', { name: /Agregar línea$/ }).click();
  await expect(
    page.getByRole('cell', { name: new RegExp(producto) }).or(page.getByRole('heading', { name: new RegExp('L.nea .*' + producto) })).first(),
  ).toBeVisible();
}

/**
 * UI19-H5-5: el pago vive en el modal de cobro. Lo abre con el botón «Cobrar» visible; a 375 px,
 * el de la barra inferior primero abre el carrito, por eso se reintenta hasta ver el modal.
 */
export async function abrirCobro50f(page: Page): Promise<void> {
  const cobro = page.getByRole('dialog', { name: 'Cobro' });
  await expect(async () => {
    if (!(await cobro.isVisible())) {
      await page.locator('button[aria-label="Cobrar venta"]:visible').first().click();
    }
    await expect(cobro).toBeVisible({ timeout: 2000 });
  }).toPass({ timeout: 20000 });
}

export async function pagarMixto50f(
  page: Page,
  montoPorLinea: string,
): Promise<void> {
  // En la venta el pago está en el modal de cobro; en otras pantallas (devoluciones) está a la vista.
  if ((await page.locator('nucleo-lineas-pago').count()) === 0) {
    await abrirCobro50f(page);
  }
  const pagos = page.locator('nucleo-lineas-pago');
  await pagos.getByRole('combobox').first().click();
  await page.getByRole('option', { name: 'Efectivo', exact: true }).click();
  // UI19-H5-9a: en el cobro de la venta el monto en efectivo se propone solo; se espera a que llegue antes de escribir.
  if ((await page.getByRole('dialog', { name: 'Cobro' }).count()) > 0) {
    await expect(pagos.getByPlaceholder('Monto', { exact: true }).first()).not.toHaveValue('');
  }
  await pagos
    .getByPlaceholder('Monto', { exact: true })
    .first()
    .fill(montoPorLinea);
  await pagos.getByRole('button', { name: /Agregar método de pago$/ }).click();
  await pagos.getByRole('combobox').nth(1).click();
  await page
    .getByRole('option', { name: /Tarjeta/ })
    .first()
    .click();
  await pagos
    .getByPlaceholder('Monto', { exact: true })
    .nth(1)
    .fill(montoPorLinea);
}

export async function revisarAuditoria50f(page: Page): Promise<void> {
  const modulo = new URL(page.url()).pathname.split('/')[1];
  const soloAuditoria = (await page.getByRole('tab').count()) === 1;

  await expect(page.locator('nucleo-audit-log-viewer')).toHaveCount(0);
  await capturarPantalla50f(page, modulo + '-detalle-general');
  await page.getByRole('tab', { name: /Auditor.a/ }).click();
  await expect(page.locator('nucleo-audit-log-viewer')).toBeVisible();
  await expect(page.locator('nucleo-audit-log-viewer ui-skeleton')).toHaveCount(0);
  await capturarPantalla50f(page, modulo + '-detalle-auditoria');

  if (! soloAuditoria) {
    await page.getByRole('tab').first().click();
    await expect(page.locator('nucleo-audit-log-viewer')).toBeHidden();
  }
}
