import { capturarPantalla50l } from '../soporte/capturas-50l';
import {
  expect,
  test,
  type Response,
  type Locator,
  type Page,
} from '@playwright/test';
import { abrirPantalla, sinErrores, vigilarErrores } from '../soporte/humo';
import { iniciarSesion } from '../soporte/sesion';
import { prepararDatos50l } from '../soporte/datos-50l';

async function elegir(
  page: Page,
  alcance: Locator,
  texto: string,
): Promise<void> {
  await page.waitForLoadState('networkidle');
  const entrada = alcance.locator('input[role=combobox]');
  await entrada.click();
  await entrada.pressSequentially(texto);
  await expect(entrada).toHaveValue(texto);
  await expect(
    page.getByRole('option', { name: texto, exact: true }),
  ).toBeVisible({ timeout: 10000 });
  await page.getByRole('option', { name: texto, exact: true }).click();
}
async function elegirVariante(
  page: Page,
  alcance: Locator,
  texto: string,
): Promise<void> {
  await elegir(page, alcance, texto);
  await alcance.getByRole('combobox').nth(1).click();
  await page.getByRole('option').first().click();
}
const selector = (page: Page, etiqueta: string) =>
  page
    .locator('nucleo-entidad-selector')
    .filter({ has: page.getByText(etiqueta, { exact: true }) });

async function auditarRegistro(page: Page, nombre: string): Promise<void> {
  await expect(page.locator('nucleo-audit-log-viewer')).toHaveCount(0);
  await page.getByRole('tab', { name: /Auditoría/ }).click();
  await expect(page.locator('nucleo-audit-log-viewer')).toBeVisible();
  await page.waitForLoadState('networkidle');
  await expect(page.locator('nucleo-audit-log-viewer ui-skeleton')).toHaveCount(
    0,
  );
  await capturarPantalla50l(page, nombre + '-auditoria');
  await page.getByRole('tab').first().click();
}
async function capturarCalendario(
  page: Page,
  etiqueta: string,
  nombre: string,
): Promise<void> {
  const modalesAntes = await page.locator('mat-dialog-container').count();
  const campo = page
    .locator('ui-campo')
    .filter({ has: page.getByText(etiqueta, { exact: true }) });
  await campo.locator('mat-datepicker-toggle button').click();
  await expect(page.locator('mat-datepicker-content')).toBeVisible();
  await capturarPantalla50l(page, nombre);
  await page.bringToFront();
  await expect(page.locator('mat-datepicker-content')).not.toHaveClass(
    /mat-datepicker-content-animating/,
  );
  if (modalesAntes > 0) {
    const controlCalendario = page
      .locator('mat-datepicker-content button')
      .first();
    await controlCalendario.focus();
    await expect(controlCalendario).toBeFocused();
    await page.keyboard.press('Escape');
  } else {
    const cerrarCalendario = page
      .locator('mat-datepicker-content')
      .getByRole('button', { name: 'Close calendar', exact: true });
    await cerrarCalendario.focus();
    await expect(cerrarCalendario).toBeFocused();
    await cerrarCalendario.press('Enter');
  }
  await expect(page.locator('mat-datepicker-content')).toBeHidden();
  await expect(page.locator('mat-dialog-container')).toHaveCount(modalesAntes);
}

async function confirmarOperacion(
  page: Page,
  boton: Locator,
  metodo: 'POST' | 'PATCH',
  ruta: RegExp,
): Promise<Response> {
  const terminada = page.waitForResponse(
    (r) =>
      r.request().method() === metodo && ruta.test(new URL(r.url()).pathname),
    { timeout: 30000 },
  );
  await boton.click();
  const respuesta = await terminada;
  await respuesta.finished();
  expect(respuesta.ok()).toBe(true);
  await page.waitForLoadState('networkidle');
  return respuesta;
}
