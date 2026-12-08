import { describe, expect, it } from 'vitest';

import { precioSugerido } from './precio-sugerido';

// D19: margen sobre el precio sin IVA, igual que margen_porcentaje de Métricas:
// precio_sin_iva = costo / (1 − margen) y después se suma el IVA.

describe('precioSugerido', () => {
  it('con IVA: costo 65 y margen 35 % sugieren 100 sin IVA y 116 con IVA del 16 %', () => {
    expect(precioSugerido({ costo: 65, precio: null, margen: '35.00', tasaIva: '16.0000', exento: false }).sugerido).toBe('116.00');
  });

  it('exento o con tasa 0 el sugerido no lleva IVA', () => {
    expect(precioSugerido({ costo: 65, precio: null, margen: '35', tasaIva: '16.0000', exento: true }).sugerido).toBe('100.00');
    expect(precioSugerido({ costo: 65, precio: null, margen: '35', tasaIva: '0.0000', exento: false }).sugerido).toBe('100.00');
  });

  it('redondea al centavo', () => {
    // 10 / 0.7 = 14.2857… → 14.29 sin IVA; × 1.16 = 16.5764 → 16.58.
    expect(precioSugerido({ costo: 10, precio: null, margen: '30', tasaIva: '16', exento: false }).sugerido).toBe('16.58');
  });

  it('con el margen apagado o sin costo no sugiere nada', () => {
    expect(precioSugerido({ costo: 65, precio: null, margen: null, tasaIva: '16', exento: false }).sugerido).toBeNull();
    expect(precioSugerido({ costo: 65, precio: null, margen: '', tasaIva: '16', exento: false }).sugerido).toBeNull();
    expect(precioSugerido({ costo: null, precio: null, margen: '35', tasaIva: '16', exento: false }).sugerido).toBeNull();
  });

  it('avisa si el precio sin IVA queda por debajo del costo, aun con el margen apagado', () => {
    // 116 con IVA = 100 sin IVA: con costo 100.01 queda abajo, con costo 100 no.
    expect(precioSugerido({ costo: 100.01, precio: 116, margen: null, tasaIva: '16', exento: false }).bajoCosto).toBe(true);
    expect(precioSugerido({ costo: 100, precio: 116, margen: null, tasaIva: '16', exento: false }).bajoCosto).toBe(false);
    expect(precioSugerido({ costo: 100, precio: null, margen: null, tasaIva: '16', exento: false }).bajoCosto).toBe(false);
  });
});
