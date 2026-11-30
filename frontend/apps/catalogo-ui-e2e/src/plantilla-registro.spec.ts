import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const temas = ['claro', 'oscuro'] as const;
const anchos = [390, 768, 1280, 1920] as const;

for (const tema of temas) {
  test(`axe plantilla de registro ${tema}`, async ({ page }) => {
    await page.goto(`/registro?tema=${tema}`);
    await page.waitForLoadState('networkidle');
    await expect(page.locator('cat-registro-page')).toBeVisible();

    const resultado = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const violaciones = resultado.violations.filter(
      (violacion) => violacion.impact === 'serious' || violacion.impact === 'critical',
    );

    expect(
      violaciones.map((violacion) => ({
        id: violacion.id,
        impacto: violacion.impact,
        selectores: violacion.nodes.map((nodo) => nodo.target),
      })),
    ).toEqual([]);
  });
}

for (const ancho of anchos) {
  test(`plantilla de registro sin desborde ${ancho}`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 900 });
    await page.goto('/registro?tema=claro');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('cat-registro-page')).toBeVisible();

    const medidas = await page.evaluate(() => {
      const main = document.querySelector('main');

      return {
        scrollWidth: Math.max(document.documentElement.scrollWidth, main?.scrollWidth ?? 0),
        innerWidth: window.innerWidth,
        mainScrollWidth: main?.scrollWidth ?? 0,
        mainClientWidth: main?.clientWidth ?? 0,
      };
    });

    expect(medidas.scrollWidth, `${ancho}px: ${medidas.scrollWidth}px`).toBeLessThanOrEqual(medidas.innerWidth);
    expect(
      medidas.mainScrollWidth,
      `${ancho}px: main ${medidas.mainScrollWidth}px > ${medidas.mainClientWidth}px`,
    ).toBeLessThanOrEqual(medidas.mainClientWidth);
  });
}

test('maestro en lectura pasa a edición y vuelve con Cancelar', async ({ page }) => {
  await page.goto('/registro?tema=claro');
  await page.waitForLoadState('networkidle');

  const maestroLectura = page.locator('cat-registro-maestro').first();
  await expect(maestroLectura.getByRole('heading', { name: 'Aceite de oliva 1 L' })).toBeVisible();

  await maestroLectura.getByRole('button', { name: 'Editar' }).click();
  await expect(maestroLectura.getByRole('heading', { name: 'Aceite de oliva 1 L' })).toBeVisible();
  await expect(maestroLectura.getByRole('button', { name: 'Guardar' })).toBeVisible();
  await expect(maestroLectura.getByLabel('Nombre')).toBeVisible();

  await maestroLectura.getByRole('button', { name: 'Cancelar' }).click();
  await expect(maestroLectura.getByRole('heading', { name: 'Aceite de oliva 1 L' })).toBeVisible();
});

test('maestro muestra las pestañas secundarias', async ({ page }) => {
  await page.goto('/registro?tema=claro');
  await page.waitForLoadState('networkidle');

  const maestroLectura = page.locator('cat-registro-maestro').first();
  await maestroLectura.getByRole('tab', { name: 'Movimientos' }).click();

  await expect(maestroLectura.getByText('Sin movimientos de inventario en el periodo.')).toBeVisible();
});

test('documento en edición: 3 líneas, descuento global y acciones de línea', async ({ page }) => {
  await page.goto('/registro?tema=claro');
  await page.waitForLoadState('networkidle');

  const documento = page.locator('cat-registro-documento').nth(1);
  await expect(documento.locator('ui-lineas tbody tr')).toHaveCount(3);
  await expect(documento.locator('ui-totales')).toContainText('$479.00');

  const descuento = documento.locator('ui-totales ui-input-dinero input');
  await descuento.fill('10');
  await expect(documento.locator('ui-totales')).toContainText('$469.00');

  await documento.getByRole('button', { name: 'Quitar línea 1: Aceite de oliva 1 L' }).click();
  await expect(documento.locator('ui-lineas tbody tr')).toHaveCount(2);

  const buscar = documento.locator('ui-lineas [agregar] input').first();
  const cantidad = documento.locator('ui-lineas [agregar] ui-input-cantidad input');
  await buscar.fill('Producto agregado');
  await cantidad.fill('2');
  await documento.getByRole('button', { name: 'Agregar línea' }).click();
  await expect(documento.locator('ui-lineas tbody tr')).toHaveCount(3);
  await expect(documento).toContainText('Producto agregado');
});

test('registros nuevos: sin folio, metadatos, pestañas, Imprimir ni badge', async ({ page }) => {
  await page.goto('/registro?tema=claro');
  await page.waitForLoadState('networkidle');

  const documentoLectura = page.locator('cat-registro-documento').first();
  await expect(documentoLectura.getByRole('heading', { name: 'Venta V-0001' })).toBeVisible();
  await expect(documentoLectura.getByText('Folio V-0001')).toBeVisible();
  await expect(documentoLectura.getByText('Anulada')).toBeVisible();
  await expect(documentoLectura.getByText('María López', { exact: true })).toHaveCount(1);
  await expect(documentoLectura.getByText('2 piezas')).toBeVisible();
  await expect(documentoLectura.getByRole('button', { name: 'Editar' })).toHaveCount(0);

  const maestroNuevo = page.locator('cat-registro-maestro').nth(1);
  await expect(maestroNuevo.getByRole('heading', { name: 'Nuevo producto' })).toBeVisible();
  await expect(maestroNuevo.getByText('Folio', { exact: false })).toHaveCount(0);
  await expect(maestroNuevo.locator('nucleo-record-tabs')).toHaveCount(0);
  await expect(maestroNuevo.getByRole('button', { name: 'Imprimir' })).toHaveCount(0);

  const documentoNuevo = page.locator('cat-registro-documento').nth(1);
  await expect(documentoNuevo.getByRole('heading', { name: 'Nueva venta' })).toBeVisible();
  await expect(documentoNuevo.getByText('V-0001')).toHaveCount(0);
  await expect(documentoNuevo.getByText('Anulada')).toHaveCount(0);
  await expect(documentoNuevo.locator('nucleo-record-tabs')).toHaveCount(0);
  await expect(documentoNuevo.getByRole('button', { name: 'Imprimir' })).toHaveCount(0);
  await expect(documentoNuevo.getByLabel('Cliente')).toBeVisible();
  await expect(documentoNuevo.getByLabel('Fecha')).toBeVisible();
  await expect(documentoNuevo.getByLabel('Sucursal')).toBeVisible();
});

test('estados de carga y error con Reintentar', async ({ page }) => {
  await page.goto('/registro?tema=claro');
  await page.waitForLoadState('networkidle');

  await expect(page.locator('ui-registro ui-skeleton').first()).toBeVisible();
  await expect(page.getByRole('alert')).toContainText('No se pudo cargar');

  await page.getByRole('button', { name: 'Reintentar' }).click();
  await expect(page.getByText('Reintentos: 1')).toBeVisible();
});

test('en pantalla angosta las líneas son tarjetas', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 900 });
  await page.goto('/registro?tema=claro');
  await page.waitForLoadState('networkidle');

  const documento = page.locator('cat-registro-documento').nth(1);
  await expect(documento.locator('ui-lineas table')).toHaveCount(0);
  await expect(documento.locator('ui-lineas ul[aria-label="Líneas del documento"]')).toBeVisible();
  await expect(documento.locator('ui-lineas li')).toHaveCount(3);
});
