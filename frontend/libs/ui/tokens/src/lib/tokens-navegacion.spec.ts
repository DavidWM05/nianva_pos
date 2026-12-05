import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import tokens from '../../tokens.json';

type Tema = 'light' | 'dark';
type Paleta = (typeof tokens.palettes)[keyof typeof tokens.palettes] & { clave: string };

const paletas = Object.entries(tokens.palettes).map(([clave, paleta]) => ({ clave, ...paleta }));

function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((indice) => {
    const canal = parseInt(hex.slice(indice, indice + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  });
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

function contraste(fondo: string, texto: string): number {
  const a = luminancia(fondo);
  const b = luminancia(texto);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function primarioDe(paleta: Paleta, tema: Tema): string {
  return paleta.primary[paleta[tema].primary];
}

describe('tokens superficie-navegacion-*', () => {
  for (const tema of ['light', 'dark'] as Tema[]) {
    const colores = tokens.semantic[tema] as Record<string, string>;

    it(`${tema}: define la superficie oscura y sus pares de texto`, () => {
      for (const nombre of [
        'superficie-navegacion-fondo',
        'superficie-navegacion-texto',
        'superficie-navegacion-texto-suave',
        'superficie-navegacion-borde',
        'superficie-navegacion-hover-fondo',
        'superficie-navegacion-activo-fondo',
        'superficie-navegacion-activo-texto',
        'superficie-navegacion-foco',
      ]) {
        expect(colores[nombre], nombre).toMatch(/^#[0-9a-f]{6}$/i);
      }
    });

    for (const paleta of paletas) {
      const etiqueta = `${paleta.nombre} ${tema}`;
      it(`${etiqueta}: texto, texto suave, activo e icono cumplen AA`, () => {
        const fondo = colores['superficie-navegacion-fondo'];
        const activoFondo = primarioDe(paleta, tema);

        for (const [texto, pareja] of [
          [colores['superficie-navegacion-texto'], 'texto'],
          [colores['superficie-navegacion-texto-suave'], 'texto suave'],
          [colores['superficie-navegacion-activo-texto'], 'activo'],
          [colores['superficie-navegacion-foco'], 'foco'],
        ] as const) {
          const ratio = contraste(pareja === 'activo' ? activoFondo : fondo, texto);
          expect(ratio, `${etiqueta} ${pareja}: ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
        }
      });
    }
  }

  it('el activo de cada paleta se deriva del primario generado', () => {
    const css = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');

    expect(css).toContain('--nv-superficie-navegacion-fondo:');
    expect(css).toContain('--nv-superficie-navegacion-activo-fondo: var(--nv-primario);');
    for (const paleta of paletas) {
      expect(css).toContain(`[data-nv-paleta="${paleta.clave}"]`);
    }
  });
});

describe('superficie de la barra lateral administrativa', () => {
  // UI19-I1: color, hover, activo y foco de los elementos de navegación viven en la hoja de ui-layout.
  const scss = readFileSync(new URL('../../../../../apps/pos/src/app/shell/sidebar/sidebar.component.scss', import.meta.url), 'utf8')
    + '\n' + readFileSync(new URL('../../../layout/src/styles/navegacion.scss', import.meta.url), 'utf8');
  const css = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

  function token(selector: string, propiedad: string): string {
    const bloque = scss.split(`\n${selector} {`)[1]?.split('\n}')[0] ?? '';
    const declaracion = bloque.match(new RegExp(`^  ${propiedad}: var\\(--nv-([\\w-]+)\\);`, 'm'));
    return declaracion?.[1] ?? '';
  }

  it('aplica los tokens de navegación y retira los fondos anteriores', () => {
    expect(scss).not.toMatch(/var\(--nv-(?:superficie|acento-suave)\)/);
    expect(token('.sidebar', 'background')).toBe('superficie-navegacion-fondo');
    expect(token('.ui-navegacion-item--activo', 'background')).toBe('superficie-navegacion-activo-fondo');
    expect(scss).toContain('var(--nv-superficie-navegacion-hover-fondo)');
    expect(scss).toContain('var(--nv-superficie-navegacion-foco)');
  });

  it.each(['nianva', ...paletas.map(({ clave }) => clave)].flatMap((clave) => ['light', 'dark'].map((tema) => ({ clave, tema }))))(
    'mantiene contraste AA en $clave $tema con los tokens aplicados',
    ({ clave, tema }) => {
      function bloque(selector: string): string {
        return css.split(`\n${selector} {\n`)[1]?.split('\n}')[0] ?? '';
      }
      const oscuro = tema === 'dark' ? '.nv-tema-oscuro' : '';
      const colores = Object.fromEntries(
        [...[bloque(':root'), bloque(oscuro), bloque(`${oscuro}[data-nv-paleta="${clave}"]`)]
          .join('\n').matchAll(/--nv-([\w-]+):\s*([^;]+);/g)].map(([, nombre, valor]) => [nombre, valor]),
      );
      function resolver(claveToken: string): string {
        const valor = colores[claveToken];
        const alias = valor?.match(/^var\(--nv-([\w-]+)\)$/)?.[1];
        return (alias ? colores[alias] : valor) ?? '';
      }

      const texto = resolver(token('.ui-navegacion-item', 'color'));
      const fondo = resolver(token('.sidebar', 'background'));
      const foco = resolver(scss.match(/--nv-foco: var\(--nv-([\w-]+)\)/)?.[1] ?? '');
      expect(contraste(fondo, foco), 'foco visible').toBeGreaterThanOrEqual(3);
      const activo = resolver(token('.ui-navegacion-item--activo', 'background'));
      const textoActivo = resolver(token('.ui-navegacion-item--activo', 'color'));
      expect(contraste(fondo, texto), 'texto normal').toBeGreaterThanOrEqual(4.5);
      expect(contraste(activo, textoActivo), 'enlace activo').toBeGreaterThanOrEqual(4.5);
      expect(contraste(resolver('superficie-navegacion-hover-fondo'), texto), 'texto con hover').toBeGreaterThanOrEqual(4.5);
    },
  );
});
