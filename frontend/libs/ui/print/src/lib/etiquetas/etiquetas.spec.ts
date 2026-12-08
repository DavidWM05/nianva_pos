import { describe, expect, it } from 'vitest';
import { formatoCodigo, prepararEtiquetas } from './etiquetas';

describe('Etiquetas de inventario', () => {
  it('elige EAN-13 solo cuando es válido el dígito verificador', () => {
    expect(formatoCodigo('7501031311309')).toBe('EAN13');
    expect(formatoCodigo('7501031311308')).toBe('CODE128');
    expect(formatoCodigo('SKU-123')).toBe('CODE128');
  });

  it('reparte de treinta en treinta y excluye productos sin código', () => {
    const resultado = prepararEtiquetas([
      { nombre: 'Agua', codigo: 'SKU-1', cantidad: 31 },
      { nombre: 'Sin código', codigo: null, cantidad: 1 },
    ]);
    expect(resultado.paginas.map((pagina) => pagina.length)).toEqual([30, 1]);
    expect(resultado.sinCodigo).toEqual(['Sin código']);
  });

  it('rechaza una tirada de más de dos mil sin truncarla', () => {
    const resultado = prepararEtiquetas([{ nombre: 'Agua', codigo: 'SKU-1', cantidad: 2001 }]);
    expect(resultado.excedeLimite).toBe(true);
    expect(resultado.paginas).toEqual([]);
  });
});
