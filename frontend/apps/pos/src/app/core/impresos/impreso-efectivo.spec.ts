import { describe, expect, it } from 'vitest';
import { impresoDeEfectivo } from '@nianva/ui-print';

describe('Impreso de efectivo', () => {
  it('conserva el folio, el importe y las firmas de entrega y recepción', () => {
    const impreso = impresoDeEfectivo({
      tipo: 'retiro', monto: '100.00', motivo: 'A la bóveda', estado: 'activo',
      encabezado: { empresa: 'Comercio', rfc: null, telefono: null, sucursal: 'Centro', folio: 'EF-1', fecha: null, usuario: 'Cajera' },
    });
    expect(impreso.encabezado.folio).toBe('EF-1');
    expect(impreso.totales).toContainEqual({ etiqueta: 'Importe', importe: '100.00', destacado: true });
    expect(impreso.firmas?.map(({ etiqueta }) => etiqueta)).toEqual(['Entrega', 'Recibe']);
  });
});
