import { expect, test } from '@playwright/test';

import { crearUsuarioComo } from './soporte/backend';
import { PASSWORD } from './soporte/sesion';

test('login usa dos paneles en escritorio y una franja de marca en movil', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/login');
  await expect(page.locator('.auth-visual')).toBeVisible();
  await expect(page.locator('.auth-card')).toBeVisible();
  const visual = await page.locator('.auth-visual').boundingBox();
  const panel = await page.locator('.auth-panel').boundingBox();
  expect(panel?.x ?? 0).toBeGreaterThanOrEqual((visual?.x ?? 0) + (visual?.width ?? 0) - 1);
  expect(Math.abs((visual?.y ?? 0) - (panel?.y ?? 0))).toBeLessThanOrEqual(1);

  await page.setViewportSize({ width: 375, height: 844 });
  await expect(page.locator('.auth-visual')).toBeHidden();
  const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(desborde).toBeLessThanOrEqual(1);
  const tarjeta = await page.locator('.auth-card').boundingBox();
  expect(tarjeta?.width ?? 0).toBeGreaterThanOrEqual(375 - 48);
  const franja = await page.locator('.auth-franja').boundingBox();
  expect(franja?.width ?? 0).toBeGreaterThanOrEqual(375 - 1);
});

for (const ruta of ['/login', '/forgot-password', '/reset-password?token=x&email=a%40b.test']) {
  test(`sin scroll horizontal a 320 px en ${ruta}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(ruta);
    const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(desborde).toBeLessThanOrEqual(1);
  });
}

test('la configuracion inicial de 2FA usa el marco de dos paneles y no desborda a 375 px', async ({ page }) => {
  const correo = 'admin-r2-marco@abarrotes.test';
  crearUsuarioComo('admin@abarrotes.test', correo);

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/login');
  await page.locator('#correo').fill(correo);
  await page.locator('#password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/two-factor\/setup/);
  await expect(page.locator('.auth-visual')).toBeVisible();
  await expect(page.locator('.auth-card--wide')).toBeVisible();

  await page.setViewportSize({ width: 375, height: 844 });
  await expect(page.locator('.auth-visual')).toBeHidden();
  const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(desborde).toBeLessThanOrEqual(1);
});
