import { describe, expect, it } from 'vitest';

import tokens from '../../tokens.json';

type Tema = 'light' | 'dark';

function luminancia(hex: string): number {
  const canales = [1, 3, 5].map((indice) => parseInt(hex.slice(indice, indice + 2), 16) / 255);
  const [r, g, b] = canales.map((canal) =>
    canal <= 0.03928 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4,
  );

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(uno: string, dos: string): number {
  const luminanciaUno = luminancia(uno);
  const luminanciaDos = luminancia(dos);

  return (Math.max(luminanciaUno, luminanciaDos) + 0.05) / (Math.min(luminanciaUno, luminanciaDos) + 0.05);
}

const TEXTO_AA = [
  ['texto', 'fondo'],
  ['texto-suave', 'fondo'],
  ['texto', 'superficie'],
  ['texto-suave', 'superficie'],
  ['texto', 'tabla-cabecera-fondo'],
  ['texto-suave', 'tabla-cabecera-fondo'],
  ['primario-texto', 'primario'],
  ['acento-texto', 'acento'],
  ['acento', 'acento-suave'],
  ['peligro', 'superficie'],
  ['exito', 'superficie'],
  ['advertencia', 'superficie'],
  ['info', 'superficie'],
] as const;

const FOCO_AA = [['foco', 'fondo']] as const;

describe('contraste de la paleta de marca', () => {
  for (const tema of ['light', 'dark'] as Tema[]) {
    const colores = tokens.semantic[tema] as Record<string, string>;

    for (const [texto, fondo] of TEXTO_AA) {
      it(`${tema}: ${texto}/${fondo} cumple AA 4.5:1`, () => {
        const ratio = contraste(colores[texto], colores[fondo]);

        expect(ratio, `${texto}/${fondo} en ${tema}: ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
      });
    }

    for (const [elemento, fondo] of FOCO_AA) {
      it(`${tema}: ${elemento}/${fondo} cumple 3:1 para foco`, () => {
        const ratio = contraste(colores[elemento], colores[fondo]);

        expect(ratio, `${elemento}/${fondo} en ${tema}: ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(3);
      });
    }
  }

  it('el texto blanco contrasta con los dos extremos del degradado de marca', () => {
    const blanco = tokens.primitive.color['marca-degradado-blanco'] ?? '#ffffff';
    for (const tono of ['marca-degradado-inicio', 'marca-degradado-fin'] as const) {
      const ratio = contraste(tokens.primitive.color[tono], blanco);
      expect(ratio, `${tono}: ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('define los semanticos de acento en ambos temas', () => {
    for (const tema of ['light', 'dark'] as Tema[]) {
      expect(tokens.semantic[tema]).toHaveProperty('acento');
      expect(tokens.semantic[tema]).toHaveProperty('acento-texto');
      expect(tokens.semantic[tema]).toHaveProperty('acento-suave');
    }
  });
});
