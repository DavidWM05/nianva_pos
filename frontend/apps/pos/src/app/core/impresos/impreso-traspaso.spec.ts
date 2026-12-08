import type { ImpresoTraspasoResource } from '@nianva/api-contrato';
import { describe, expect, it } from 'vitest';

import { impresoDeTraspaso } from './impreso-traspaso';

// C4 (UI-12): la remisión del traspaso. Sirve a quien lleva la mercancía: folio, origen, destino,
// líneas con sus lotes y las firmas de quien envía y quien recibe. No calcula nada: el faltante y
// su valor son los que publica el servidor.

const encabezado = {
  empresa: 'Abarrotes La Esquina', rfc: null, telefono: null, logo_url: 'https://ejemplo.test/logo.png',
  sucursal: 'Centro', folio: 'TR-1-7', fecha: '2026-12-07T10:00:00-06:00', usuario: 'Elena Envía',
};
const linea = {
  id: 'L1', variante_id: 5, producto_nombre: 'Queso fresco', variante_nombre: '1 kg', codigo_barras: '750100',
  cantidad_enviada: '3.000', cantidad_recibida: null, cantidad_faltante: null, costo_unitario: '4.50', valor_faltante: null,
  lotes: [{ codigo: 'L-A', fecha_caducidad: '2027-01-15', cantidad: '2.000' }, { codigo: null, fecha_caducidad: null, cantidad: '1.000' }],
};
const enTransito: ImpresoTraspasoResource = {
  encabezado,
  pie: { mensaje_ticket: 'Gracias por su compra' },
  traspaso: {
    id: 'T1', folio: 'TR-1-7', estado: 'en_transito', sucursal_origen_id: 1, sucursal_destino_id: 2,
    sucursal_origen_nombre: 'Centro', sucursal_destino_nombre: 'Norte', enviado_en: '2026-12-07T10:00:00Z',
    recibido_en: null, cancelado_en: null, enviado_por_nombre: 'Elena Envía', recibido_por_nombre: null,
    cancelado_por_nombre: null, valor_faltante: null, lineas: [linea],
  },
};
const recibido: ImpresoTraspasoResource = {
  ...enTransito,
  traspaso: {
    ...enTransito.traspaso, estado: 'recibido', recibido_por_nombre: 'Raúl Recibe', valor_faltante: '4.50',
    lineas: [{ ...linea, cantidad_recibida: '2.000', cantidad_faltante: '1.000', valor_faltante: '4.50' }],
  },
};

describe('impresoDeTraspaso', () => {
  it('lleva el encabezado del servidor, el origen, el destino y el estado', () => {
    const impreso = impresoDeTraspaso(enTransito);

    expect(impreso.titulo).toBe('Remisión de traspaso');
    expect(impreso.encabezado).toEqual({
      empresa: 'Abarrotes La Esquina', rfc: null, telefono: null, sucursal: 'Centro', folio: 'TR-1-7',
      fecha: '2026-12-07T10:00:00-06:00', usuario: 'Elena Envía',
    });
    expect(impreso.datos).toEqual([
      { etiqueta: 'Origen', valor: 'Centro' }, { etiqueta: 'Destino', valor: 'Norte' }, { etiqueta: 'Estado', valor: 'En tránsito' },
    ]);
    expect(impreso.pagos).toEqual([]);
    expect(impreso.pie).toBeNull();
  });

  it('en tránsito lista lo enviado con un renglón por lote y deja las dos firmas', () => {
    const impreso = impresoDeTraspaso(enTransito);

    expect(impreso.tabla?.columnas.map(({ titulo }) => titulo)).toEqual(['Producto', 'Enviado']);
    expect(impreso.tabla?.filas).toEqual([
      [{ texto: 'Queso fresco (1 kg)' }, { cantidad: '3.000', unidad: '' }],
      [{ texto: 'Lote L-A · caduca 15/01/2027' }, { cantidad: '2.000', unidad: '' }],
      [{ texto: 'Lote sin código' }, { cantidad: '1.000', unidad: '' }],
    ]);
    expect(impreso.totales).toEqual([]);
    expect(impreso.firmas).toEqual([{ etiqueta: 'Envía', nombre: 'Elena Envía' }, { etiqueta: 'Recibe', nombre: null }]);
  });

  it('recibido agrega lo recibido, el faltante y su valor tal como los publica el servidor', () => {
    const impreso = impresoDeTraspaso(recibido);

    expect(impreso.tabla?.columnas.map(({ titulo }) => titulo)).toEqual(['Producto', 'Enviado', 'Recibido', 'Faltante']);
    expect(impreso.tabla?.filas[0]).toEqual([
      { texto: 'Queso fresco (1 kg)' }, { cantidad: '3.000', unidad: '' }, { cantidad: '2.000', unidad: '' }, { cantidad: '1.000', unidad: '' },
    ]);
    expect(impreso.tabla?.filas[1]).toEqual([{ texto: 'Lote L-A · caduca 15/01/2027' }, { cantidad: '2.000', unidad: '' }, { texto: '' }, { texto: '' }]);
    expect(impreso.totales).toEqual([{ etiqueta: 'Valor del faltante', importe: '4.50', destacado: true }]);
    expect(impreso.firmas).toEqual([{ etiqueta: 'Envía', nombre: 'Elena Envía' }, { etiqueta: 'Recibe', nombre: 'Raúl Recibe' }]);
  });

  it('recibido completo no imprime un faltante en cero', () => {
    const completo = { ...recibido, traspaso: { ...recibido.traspaso, valor_faltante: '0.00' } };

    expect(impresoDeTraspaso(completo).totales).toEqual([]);
  });
});
