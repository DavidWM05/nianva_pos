import type { Page } from '@playwright/test';

import { abrirPantalla } from './humo';

export async function abrirProductoPorNombre(page: Page, nombre: string): Promise<void> {
  await abrirPantalla(page, '/inventario');
  const busqueda = page.waitForResponse(respuesta => {
    const url = new URL(respuesta.url());
    return url.pathname === '/api/v1/productos' && url.searchParams.get('q') === nombre;
  });
  await page.getByRole('searchbox', { name: 'Nombre o código de barras/SKU...' }).fill(nombre);
  const { data } = await (await busqueda).json() as { data: { id: number; nombre: string }[] };
  const producto = data.find(fila => fila.nombre === nombre);
  if (!producto) throw new Error('No se encontró el producto de prueba');
  await abrirPantalla(page, '/inventario/productos/' + producto.id);
}
