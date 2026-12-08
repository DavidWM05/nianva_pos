import { expect, test, type Page } from '@playwright/test';

import { codigoTotp, secretoDosFactor } from '../soporte/backend';
import { abrirPantalla } from '../soporte/humo';
import { abrirProductoPorNombre } from '../soporte/producto-en-inventario';
import { PASSWORD } from '../soporte/sesion';

// D3: importar requiere inventario.crear; el admin del escenario lo tiene y entra con 2FA.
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

test('descarga la plantilla, corrige un error y aplica el saldo inicial de un producto', async ({ page }) => {
  test.setTimeout(120000);
  await entrarConDosFactor(page, ADMIN);
  await abrirPantalla(page, '/inventario/productos');
  await page.getByRole('link', { name: 'Importar', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Importar catálogo' })).toBeVisible();

  const descarga = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Descargar plantilla' }).click();
  expect((await descarga).suggestedFilename()).toBe('productos-plantilla.csv');

  const entrada = page.getByLabel('Archivo de catálogo');
  const nombre = 'Producto importado ' + Date.now();
  const cabecera = 'nombre,costo,precio_venta,existencia_inicial\n';
  await entrada.setInputFiles({
    name: 'catalogo.csv', mimeType: 'text/csv', buffer: Buffer.from(cabecera + nombre + ',,10,4\n'),
  });
  await page.getByRole('button', { name: 'Validar archivo' }).click();
  const aplicar = page.getByRole('button', { name: 'Aplicar', exact: true });
  await expect(page.getByRole('row').filter({ hasText: 'costo' })).toBeVisible();
  await expect(aplicar).toBeDisabled();

  await entrada.setInputFiles({
    name: 'catalogo.csv', mimeType: 'text/csv', buffer: Buffer.from(cabecera + nombre + ',5,10,4\n'),
  });
  await page.getByRole('button', { name: 'Validar archivo' }).click();
  await expect(aplicar).toBeEnabled();
  await aplicar.click();
  await expect(page.getByText('Importación aplicada.')).toBeVisible();
  await page.getByRole('link', { name: 'Ver productos' }).click();
  await abrirProductoPorNombre(page, nombre);
  await expect(page.getByRole('heading', { name: nombre })).toBeVisible();
  await page.getByRole('tab', { name: 'Kardex' }).click();
  await expect(page.getByRole('row').filter({ hasText: 'Saldo inicial' })).toContainText('4');
});
