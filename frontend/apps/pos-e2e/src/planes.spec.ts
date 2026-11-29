import { expect, test } from '@playwright/test';

import { abrirPantalla, sinErrores, vigilarErrores } from './soporte/humo';
import { iniciarSesion } from './soporte/sesion';

const PLANES = {
  basico: 'vendedor+e2e-basico@abarrotes.test',
  avanzado: 'vendedor+e2e-avanzado@abarrotes.test',
  pro: 'vendedor+e2e-pro@abarrotes.test',
  soloLectura: 'vendedor+e2e-solo@abarrotes.test',
} as const;

test.describe('P2 · planes', () => {
  test('Básico: una función no concedida lleva a Función no incluida', async ({ page }) => {
    await iniciarSesion(page, PLANES.basico);
    const errores = vigilarErrores(page);
    await abrirPantalla(page, '/nucleo');

    await page.goto('/crm/clientes');
    await expect(page).toHaveURL(/funcion-no-incluida/);
    await expect(page.getByRole('heading', { name: 'Función no incluida' })).toBeVisible();
    await expect(page.getByText(/Tu plan no incluye esta función: Clientes/)).toBeVisible();

    sinErrores(errores, '/planes/basico');
  });

  test('Básico: la cuota de terminales llena bloquea el alta', async ({ page }) => {
    await iniciarSesion(page, PLANES.basico);
    const errores = vigilarErrores(page);
    await abrirPantalla(page, '/terminales');

    await page.getByRole('button', { name: 'Nueva terminal' }).click();
    await expect(page).toHaveURL(/\/terminales\/nuevo$/);
    await expect(page.getByText('Terminales habilitadas: 1 de 1')).toBeVisible();
    await expect(page.getByText('Límite de terminales alcanzado.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Guardar terminal' })).toBeDisabled();

    sinErrores(errores, '/planes/basico/cuota');
  });

  test('Avanzado y Pro abren funciones de su tramo', async ({ page }) => {
    await iniciarSesion(page, PLANES.avanzado);
    await abrirPantalla(page, '/apartados');
    await expect(page).not.toHaveURL(/funcion-no-incluida/);

    await page.context().clearCookies();
    await iniciarSesion(page, PLANES.pro);
    await abrirPantalla(page, '/cuentas-pagar');
    await expect(page).not.toHaveURL(/funcion-no-incluida/);
  });

  test('Solo lectura avisa, se recupera activando y el giro no amplía features', async ({ page }) => {
    await iniciarSesion(page, PLANES.soloLectura);
    const errores = vigilarErrores(page);
    await abrirPantalla(page, '/nucleo');
    await expect(page.getByText(/Modo solo lectura/)).toBeVisible();

    await abrirPantalla(page, '/configuracion?tab=licencia');
    await expect(page.getByRole('button', { name: 'Activar licencia' })).toBeVisible();
    await page.locator('input[name="codigo"]').fill('  ni-recu-0001  ');
    await page.getByRole('button', { name: 'Activar licencia' }).click();
    await expect(page.getByText('Licencia activada.')).toBeVisible();
    await expect(page.getByText(/Modo solo lectura/)).toHaveCount(0);

    const leerFeatures = () => page.evaluate(async () => {
      const config = await fetch('/config.json').then((r) => r.json());
      const r = await fetch(config.apiBaseUrl + '/api/v1/sesion', { credentials: 'include' });
      return (await r.json()).data.plan.features as string[];
    });
    const antes = await leerFeatures();
    const giro = await page.evaluate(async () => {
      const config = await fetch('/config.json').then((r) => r.json());
      const csrf = document.cookie.match(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/)?.[1] ?? '';
      const r = await fetch(config.apiBaseUrl + '/api/v1/configuracion/perfil-giro', {
        method: 'PUT', credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-XSRF-TOKEN': decodeURIComponent(csrf) },
        body: JSON.stringify({ perfil: 'generico' }),
      });
      return r.status;
    });
    expect(giro).toBe(200);
    const despues = await leerFeatures();
    expect(despues.sort()).toEqual(antes.sort());

    sinErrores(errores, '/planes/solo-lectura');
  });
});

test('Pro puede dar de alta una sucursal nueva', async ({ page }) => {
  await iniciarSesion(page, PLANES.pro);
  await abrirPantalla(page, '/sucursales');
  await page.getByText('Nueva sucursal', { exact: true }).click();
  await page.locator('input[name="nombre"]').fill(`Sucursal E2E ${Date.now()}`);
  await page.getByRole('button', { name: 'Crear sucursal' }).click();
  await expect(page).toHaveURL(/\/sucursales\/\d+$/);
  await expect(page.getByText(/Sucursal E2E/)).toBeVisible();
});

test('Avanzado no ve Sucursales en el menú por plan', async ({ page }) => {
  await iniciarSesion(page, PLANES.avanzado);
  await abrirPantalla(page, '/nucleo');
  await expect(page.getByText('Sucursales', { exact: true })).toHaveCount(0);
});