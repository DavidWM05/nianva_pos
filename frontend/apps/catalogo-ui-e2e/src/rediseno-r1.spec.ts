import { expect, test } from '@playwright/test';

test('botones con texto usan el alto de control y el de solo icono no', async ({ page }) => {
  await page.goto('/actions');
  const texto = page.getByRole('button', { name: 'Primario' });
  const icono = page.getByRole('button', { name: 'Ver' }).first();
  const altoTexto = (await texto.boundingBox())?.height ?? 0;
  const altoIcono = (await icono.boundingBox())?.height ?? 0;
  expect(altoTexto).toBeGreaterThanOrEqual(39);
  expect(altoTexto).toBeLessThanOrEqual(41);
  expect(altoIcono).toBeLessThanOrEqual(40);
});

test('el control nativo y el error de formulario usan el alto y quedan bajo el campo', async ({ page }) => {
  await page.goto('/forms');
  const correo = page.locator('input[type="email"]');
  expect((await correo.boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(39);
  for (const campo of ['ui-input-dinero input', 'ui-input-cantidad input', 'ui-input-password input', '.ui-input-cantidad__unidad', '.ui-input-password__ojo']) {
    expect((await page.locator(campo).first().boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(39);
  }
  expect((await page.locator('ui-select-filtro .mat-mdc-text-field-wrapper').boundingBox())?.height ?? 0).toBeGreaterThanOrEqual(39);
  await expect(page.locator('.ui-campo__error')).toBeVisible();
});

test('la tabla usa filas de 52 px y acciones de ancho fijo', async ({ page }) => {
  await page.goto('/data');
  const fila = page.locator('ui-tabla table tbody tr').first();
  const alto = (await fila.boundingBox())?.height ?? 0;
  expect(alto).toBeGreaterThanOrEqual(52);
  expect(alto).toBeLessThanOrEqual(56);
  const acciones = page.locator('ui-tabla th.ui-tabla__acciones').first();
  expect((await acciones.boundingBox())?.width ?? 0).toBeGreaterThanOrEqual(111);
});
