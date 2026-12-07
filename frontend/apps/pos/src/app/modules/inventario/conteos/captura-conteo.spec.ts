import { describe, expect, it } from 'vitest';
import { lineaCapturada, varianteEscaneada } from './captura-conteo';

describe('Captura de conteo', () => {
  it('elige por código exacto y conserva los ceros del escaneo', () => {
    const exacta = { id: 2, codigo: '00123' };
    expect(varianteEscaneada(' 00123 ', [{ id: 1, codigo: '123' }, exacta])).toEqual(exacta);
    expect(varianteEscaneada('0123', [exacta])).toBeNull();
  });

  it('acepta cero y exige un lote existente o los datos del lote encontrado', () => {
    expect(lineaCapturada(2, '0', false, {})).toEqual({ variante_id: 2, contado: 0 });
    expect(lineaCapturada(2, '0', true, {})).toBeNull();
    expect(lineaCapturada(2, '1.250', true, { id: 'lote' })).toEqual({
      variante_id: 2, contado: 1.25, lote_id: 'lote',
    });
    expect(lineaCapturada(2, '1', true, { codigo: ' HALLADO ', caducidad: '2027-05' })).toEqual({
      variante_id: 2, contado: 1, lote_codigo: 'HALLADO', fecha_caducidad: '2027-05',
    });
  });
});
