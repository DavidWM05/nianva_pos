import { expect, test } from '@playwright/test';

test('el catálogo muestra el contexto y las acciones accesibles de venta', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/espacio-venta');

  await expect(page.getByRole('heading', { name: 'Espacio de venta' })).toBeVisible();
  const barra = page.getByRole('navigation', { name: 'Acciones de venta' });
  await expect(barra.getByRole('button', { name: 'Buscar producto' })).toBeVisible();
  await expect(barra.getByRole('button', { name: 'Cobrar' })).toBeVisible();
  await expect(barra.getByRole('button', { name: 'Cancelar línea' })).toBeDisabled();
  await expect(barra.getByRole('link', { name: 'Historial de ventas' })).toHaveAttribute('href', '/report/serie');
  await expect(page.locator('.espacio-venta__contexto')).toContainText('Caja abierta');
  await barra.getByRole('button', { name: 'Buscar producto' }).click();
  await expect(page.getByRole('textbox', { name: 'Producto' })).toBeFocused();
});

test('a 375 px se puede usar la barra por encima del total fijo', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto('/espacio-venta?tema=oscuro');

  const barra = page.getByRole('navigation', { name: 'Acciones de venta' });
  const total = page.locator('.venta__resumen-fijo');
  await expect(total.getByText('Total')).toBeVisible();
  await expect(total).toHaveCSS('position', 'fixed');
  await barra.scrollIntoViewIfNeeded();
  const rectBarra = await barra.boundingBox();
  const rectTotal = await total.boundingBox();
  if (!rectBarra || !rectTotal) throw new Error('Falta la barra o el total fijo');
  expect(rectBarra.y + rectBarra.height).toBeLessThanOrEqual(rectTotal.y);
  await barra.getByRole('button', { name: 'Cobrar' }).click();
  await expect(page.getByRole('dialog', { name: 'Cobro de ejemplo' })).toBeVisible();
});
