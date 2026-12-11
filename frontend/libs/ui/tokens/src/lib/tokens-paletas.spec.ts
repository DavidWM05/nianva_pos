import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const paletas = ['nianva', 'oceano', 'bosque', 'terracota', 'grafito'] as const;
const pares = [
  ['texto', 'fondo', 4.5], ['texto-suave', 'fondo', 4.5],
  ['texto', 'superficie', 4.5], ['texto-suave', 'superficie', 4.5],
  ['texto', 'tabla-cabecera-fondo', 4.5], ['texto-suave', 'tabla-cabecera-fondo', 4.5],
  ['primario-texto', 'primario', 4.5], ['acento-texto', 'acento', 4.5],
  ['acento', 'acento-suave', 4.5], ['peligro', 'superficie', 4.5],
  ['exito', 'superficie', 4.5], ['advertencia', 'superficie', 4.5],
  ['info', 'superficie', 4.5], ['foco', 'fondo', 3],
] as const;

function bloque(selector: string): string {
  return css.split(`\n${selector} {\n`)[1]?.split('\n}')[0] ?? '';
}

function valores(b: string): Record<string, string> {
  return Object.fromEntries([...b.matchAll(/--nv-([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]));
}

function luminancia(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((indice) => {
    const canal = parseInt(hex.slice(indice, indice + 2), 16) / 255;
    return canal <= 0.04045 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  });
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

describe('paletas generadas por tema', () => {
  for (const clave of paletas) {
    for (const oscuro of [false, true]) {
      const tema = oscuro ? '.nv-tema-oscuro' : '';
      const selector = clave === 'nianva' ? tema || ':root' : `${tema}[data-nv-paleta="${clave}"]`;
      const etiqueta = `${clave} ${oscuro ? 'oscuro' : 'claro'}`;
      const base = { ...valores(bloque(':root')), ...(oscuro ? valores(bloque(tema)) : {}) };
      const colores = { ...base, ...valores(bloque(selector)) };

      it(`${etiqueta} genera un único bloque con alias de marca`, () => {
        expect(css.split(`\n${selector} {\n`)).toHaveLength(2);
        expect(valores(bloque(selector))).toHaveProperty('primario');
        expect(valores(bloque(selector))).toHaveProperty('acento');
      });

      it(`${etiqueta} cumple los pares de contraste AA de marca`, () => {
        expect(bloque(selector)).not.toBe('');
        for (const [texto, fondo, minimo] of pares) {
          const a = luminancia(colores[texto]);
          const b = luminancia(colores[fondo]);
          const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          expect(ratio, `${etiqueta} ${texto}/${fondo}: ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(minimo);
        }
        for (const estado of ['exito', 'advertencia', 'peligro', 'info']) {
          expect(colores[estado]).toBe(base[estado]);
        }
      });
    }
  }
});
