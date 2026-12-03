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
