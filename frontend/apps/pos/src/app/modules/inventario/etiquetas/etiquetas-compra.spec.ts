import { describe, expect, it } from 'vitest';
import { etiquetasDeCompra } from './etiquetas-compra';

describe('Etiquetas de una compra', () => {
  it('precarga cada variante con todas las piezas recibidas y conserva los ceros del código', () => {
    expect(etiquetasDeCompra({ nombre: 'Agua', precio_venta: '12.00', categoria: { id: 1, nombre: 'Bebidas' } },
      { id: 10, nombre: '1 L', codigo_barras: '001234', precio_venta: null }, 12)).toEqual({
      productoId: undefined, varianteId: 10, nombre: 'Agua · 1 L', codigo: '001234',
      cantidad: 12, precio: '12.00', categoria: 'Bebidas',
    });
  });
});
