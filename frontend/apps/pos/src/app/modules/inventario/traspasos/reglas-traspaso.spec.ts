import { describe, expect, it } from 'vitest';

import { acciones, cuerpoDeRecepcion, existenciaEnOrigen, existenciasPorSucursal, faltanteDe, lineasDeRecepcion, resumenFaltante } from './reglas-traspaso';

// C4: quién puede recibir o cancelar según el estado y la sucursal del usuario (D9), y la vista
// previa del faltante mientras se captura lo recibido. El valor final lo publica el servidor.

const base = { estado: 'en_transito' as const, sucursal_origen_id: 1, sucursal_destino_id: 2 };

describe('acciones del traspaso', () => {
  it('en tránsito, la sucursal destino recibe y la de origen cancela', () => {
    expect(acciones(base, { sucursal: 2, permisos: ['inventario.recibir_traspaso', 'inventario.traspasar'] }))
      .toEqual({ recibir: true, cancelar: false });
    expect(acciones(base, { sucursal: 1, permisos: ['inventario.recibir_traspaso', 'inventario.traspasar'] }))
      .toEqual({ recibir: false, cancelar: true });
  });

  it('sin el permiso de cada acción no la ofrece, aunque sea su sucursal', () => {
    expect(acciones(base, { sucursal: 2, permisos: ['inventario.ver'] })).toEqual({ recibir: false, cancelar: false });
    expect(acciones(base, { sucursal: 1, permisos: ['inventario.recibir_traspaso'] })).toEqual({ recibir: false, cancelar: false });
  });

  it('una tercera sucursal no recibe ni cancela; con sucursales.todas hace ambas', () => {
    const todo = ['inventario.recibir_traspaso', 'inventario.traspasar'];
    expect(acciones(base, { sucursal: 3, permisos: todo })).toEqual({ recibir: false, cancelar: false });
    expect(acciones(base, { sucursal: 3, permisos: [...todo, 'sucursales.todas'] })).toEqual({ recibir: true, cancelar: true });
  });

  it('recibido o cancelado ya no ofrece acciones', () => {
    const todo = { sucursal: 1, permisos: ['inventario.recibir_traspaso', 'inventario.traspasar', 'sucursales.todas'] };
    expect(acciones({ ...base, estado: 'recibido' }, todo)).toEqual({ recibir: false, cancelar: false });
    expect(acciones({ ...base, estado: 'cancelado' }, todo)).toEqual({ recibir: false, cancelar: false });
  });
});

describe('recepción', () => {
  const lineas = [
    { variante_id: 5, producto_nombre: 'Queso', variante_nombre: '1 kg', cantidad_enviada: '3.000', costo_unitario: '4.50' },
    { variante_id: 6, producto_nombre: 'Agua', variante_nombre: null, cantidad_enviada: '2.000', costo_unitario: '10.00' },
  ];

  it('propone lo enviado como recibido', () => {
    expect(lineasDeRecepcion(lineas)).toEqual([
      { variante_id: 5, etiqueta: 'Queso (1 kg)', enviada: 3, recibida: 3, costo: '4.50' },
      { variante_id: 6, etiqueta: 'Agua', enviada: 2, recibida: 2, costo: '10.00' },
    ]);
  });

  it('el faltante de una línea va en piezas y en pesos; sin faltante es cero', () => {
    expect(faltanteDe({ variante_id: 5, etiqueta: 'Queso', enviada: 3, recibida: 2, costo: '4.50' })).toEqual({ cantidad: 1, valor: '4.50' });
    expect(faltanteDe({ variante_id: 5, etiqueta: 'Queso', enviada: 0.5, recibida: 0.25, costo: '4.50' })).toEqual({ cantidad: 0.25, valor: '1.13' });
    expect(faltanteDe({ variante_id: 6, etiqueta: 'Agua', enviada: 2, recibida: 2, costo: '10.00' })).toEqual({ cantidad: 0, valor: '0.00' });
  });

  it('el resumen suma las líneas con faltante', () => {
    const captura = [
      { variante_id: 5, etiqueta: 'Queso', enviada: 3, recibida: 2, costo: '4.50' },
      { variante_id: 6, etiqueta: 'Agua', enviada: 2, recibida: 0, costo: '10.00' },
    ];
    expect(resumenFaltante(captura)).toEqual({ lineas: 2, cantidad: 3, valor: '24.50' });
  });

  it('envía lo recibido por variante', () => {
    expect(cuerpoDeRecepcion([{ variante_id: 5, etiqueta: 'Queso', enviada: 3, recibida: 2, costo: '4.50' }]))
      .toEqual({ lineas: [{ variante_id: 5, cantidad: 2 }] });
  });
});

describe('existencia en el origen del alta', () => {
  it('con el stock por sucursal toma el del origen elegido; sin fila es cero', () => {
    const existencias = existenciasPorSucursal([{ sucursal_id: 7, stock_actual: '2.500' }, { sucursal_id: 301, stock_actual: '4.000' }]);

    expect(existenciaEnOrigen({ stock_actual: 4, existencias }, 7, 301)).toBe(2.5);
    expect(existenciaEnOrigen({ stock_actual: 4, existencias }, 9, 301)).toBe(0);
  });

  it('sin el stock por sucursal solo conoce la existencia de la sucursal del usuario', () => {
    expect(existenciasPorSucursal(undefined)).toBeUndefined();
    expect(existenciaEnOrigen({ stock_actual: 4 }, 301, 301)).toBe(4);
    expect(existenciaEnOrigen({ stock_actual: 4 }, 7, 301)).toBeNull();
    expect(existenciaEnOrigen({}, 301, 301)).toBeNull();
  });
});
