import { expect, test, type Page } from '@playwright/test';

import { conMinutosInactividad } from './soporte/backend';
import { PASSWORD } from './soporte/sesion';

const VENDEDOR = 'vendedor@abarrotes.test';

async function entrar(page: Page): Promise<void> {
  await page.clock.install({ time: new Date('2026-12-11T10:00:00Z') });
  await page.goto('/login');
  await page.locator('#correo').fill(VENDEDOR);
  await page.locator('#password').fill(PASSWORD);
  await page.getByRole('button', { name: /Iniciar sesi/i }).click();
  await expect(page.locator('nucleo-pos-layout')).toBeVisible({ timeout: 20000 });
}

test('inactividad: el aviso aparece en dos pestañas y «Seguir trabajando» las mantiene dentro', async ({ page }) => {
  conMinutosInactividad(VENDEDOR, 5);
  await entrar(page);
  const segunda = await page.context().newPage();
  await segunda.goto('/');
  await expect(segunda.locator('nucleo-pos-layout')).toBeVisible({ timeout: 20000 });
  // Con la suite completa el backend responde más lento: si el Inicio sigue cargando al adelantar
  // el reloj, esas respuestas llegan con la hora nueva y reinician la cuenta de inactividad.
  await page.waitForLoadState('networkidle');
  await segunda.waitForLoadState('networkidle');

  await page.clock.fastForward(4 * 60 * 1000);
  await page.clock.pauseAt(new Date('2026-12-11T10:04:30Z'));

  await expect(page.getByRole('dialog').getByText(/Sigues ah/i)).toBeVisible();
  await expect(segunda.getByRole('dialog').getByText(/Sigues ah/i)).toBeVisible();

  await page.getByRole('dialog').getByRole('button', { name: 'Seguir trabajando' }).click({ force: true });
  await page.clock.resume();

  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(segunda.getByRole('dialog')).toBeHidden();
  await expect(page).not.toHaveURL(/\/login/);
  await expect(segunda).not.toHaveURL(/\/login/);
});
