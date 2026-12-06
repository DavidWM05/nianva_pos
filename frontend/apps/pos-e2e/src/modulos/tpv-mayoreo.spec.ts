import { expect, test } from '@playwright/test';
import { asegurarCajaAbierta } from '../soporte/api';
import { usuarioConPermisosExtra } from '../soporte/backend';
import { abrirCobro50f, agregarAgua50f } from '../soporte/flujo-50f';
import { abrirPantalla } from '../soporte/humo';
import { abrirProductoPorNombre } from '../soporte/producto-en-inventario';
import { iniciarSesion } from '../soporte/sesion';
import { prepararProductoLargoB1 } from '../soporte/tpv-b1';

const USUARIO = 'mayoreo-e2e@abarrotes.test';
const PRODUCTO = 'Producto de mayoreo E2E';

test('configura dos escalones y conserva el aplicado en el carrito y el ticket', async ({ page }) => {
  test.setTimeout(180_000);
  page.setDefaultTimeout(15_000);
  prepararProductoLargoB1(PRODUCTO, '10.00', 100);
  usuarioConPermisosExtra('vendedor@abarrotes.test', USUARIO, 'Mayoreo E2E', ['reglas_precio.ver', 'reglas_precio.editar']);
  await page.addInitScript(() => { window.print = () => undefined; });
  await iniciarSesion(page, USUARIO);
  await asegurarCajaAbierta(page);

  await abrirProductoPorNombre(page, PRODUCTO);
  await page.locator('nucleo-variantes-list').getByRole('button', { name: 'Editar', exact: true }).click();
  const editor = page.locator('nucleo-mayoreo-variante');
  for (const [indice, cantidad, precio] of [[1, '12', '8.5'], [2, '24', '8']]) {
    await editor.getByRole('button', { name: 'Agregar escalón' }).click();
    await editor.getByLabel('Cantidad mínima del escalón ' + indice).fill(String(cantidad));
    await editor.getByLabel('Precio unitario del escalón ' + indice).fill(String(precio));
  }
  await editor.getByRole('button', { name: 'Guardar escalones' }).click();
  await expect(editor.getByRole('status')).toHaveText('Escalones guardados.');

  await abrirPantalla(page, '/tpv/venta');
  await agregarAgua50f(page, PRODUCTO);
  const fila = page.locator('nucleo-editor-lineas-producto').getByRole('row').filter({ hasText: PRODUCTO });
  await expect(fila).toContainText('$10.00');
  await fila.getByRole('spinbutton').fill('12');
  await expect(fila).toContainText('$8.50');
  await expect(fila).toContainText('Mayoreo desde 12');

  await abrirCobro50f(page);
  await page.locator('nucleo-lineas-pago').getByRole('combobox').first().click();
  await page.getByRole('option', { name: 'Efectivo', exact: true }).click();
  await page.getByRole('button', { name: /Registrar venta$/ }).click();
  await expect(page.getByRole('heading', { name: /Venta .* registrada/ })).toBeVisible();
  await page.getByRole('button', { name: /Imprimir ticket$/ }).click();
  await expect(page.frameLocator('#ui-impresion').locator('.ui-impreso')).toContainText('Mayoreo desde 12');
});
