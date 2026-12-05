import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { VentaCotizacion, VentaService } from '@nianva/domain-tpv';
import { Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { LineasVentaAlmacen } from './lineas-venta-almacen';

const linea = { variante_id: 7, cantidad: 1, etiqueta: 'Pieza' };

function montar() {
  const anterior = new Subject<VentaCotizacion>();
  const actual = new Subject<VentaCotizacion>();
  const cotizar = vi.fn().mockReturnValueOnce(anterior).mockReturnValueOnce(actual);
  TestBed.configureTestingModule({ providers: [LineasVentaAlmacen, { provide: VentaService, useValue: { cotizar } }] });
  return { almacen: TestBed.inject(LineasVentaAlmacen), cotizar, anterior, actual };
}

describe('Estado de cotización del carrito', () => {
  it('expone el subtotal cotizado y descarta una respuesta que llega tarde', () => {
    const { almacen, anterior, actual } = montar();
    expect(almacen.estadoCotizacion()).toBe('vacia');
    almacen.agregarLinea(linea);
    expect(almacen.estadoCotizacion()).toBe('cotizando');
    almacen.establecerContexto(null, 18);
    actual.next({ items: [], subtotal: '8.75', impuesto: '0.00' });
    anterior.next({ items: [], subtotal: '4.50', impuesto: '0.00' });

    expect(almacen.estadoCotizacion()).toBe('vigente');
    expect(almacen.subtotal()).toBe(8.75);
  });

  it('avisa del cambio de precio al recotizar por lista, sin sustituir el resultado por un error viejo', () => {
    const { almacen, anterior, actual } = montar();
    almacen.agregarLinea(linea);
    anterior.next({ items: [], subtotal: '4.50', impuesto: '0.00' });
    almacen.establecerContexto(null, 18);
    actual.next({ items: [], subtotal: '8.75', impuesto: '0.00' });
    anterior.error(new HttpErrorResponse({ status: 500 }));

    expect(almacen.estadoCotizacion()).toBe('cambio_precio');
    expect(almacen.subtotal()).toBe(8.75);
  });

  it('distingue los errores de cotización y la existencia insuficiente', () => {
    const { almacen, anterior, actual } = montar();
    almacen.agregarLinea(linea);
    anterior.error(new HttpErrorResponse({ status: 500 }));
    expect(almacen.estadoCotizacion()).toBe('error');

    almacen.recotizar();
    actual.error(new HttpErrorResponse({ status: 422, error: { error_code: 'stock_insuficiente' } }));
    expect(almacen.estadoCotizacion()).toBe('existencia_insuficiente');
  });
});
