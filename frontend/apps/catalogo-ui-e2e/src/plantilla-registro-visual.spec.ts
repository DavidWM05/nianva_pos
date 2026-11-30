import { expect, test } from '@playwright/test';

const ESTILO_DE_CAPTURA = `
  ui-shell, .ui-shell, .ui-shell__menu { height: auto !important; }
  .ui-shell__contenido { overflow: visible !important; }
  #p-license-host { display: none !important; }
`;

const temas = ['claro', 'oscuro'] as const;
const anchos = [390, 768, 1280, 1920] as const;

for (const tema of temas) {
  for (const ancho of anchos) {
    test(`captura plantilla de registro ${tema} ${ancho}`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 900 });
      await page.goto(`/registro?tema=${tema}`);
      await page.waitForLoadState('networkidle');
      await expect(page.locator('cat-registro-page')).toBeVisible();
      await page.addStyleTag({ content: ESTILO_DE_CAPTURA });

      await expect(page).toHaveScreenshot(`catalogo-registro-${tema}-${ancho}.png`, {
        fullPage: true,
      });
    });
  }
}
