import { TestBed } from '@angular/core/testing';
import { VentaService } from '@nianva/domain-tpv';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { LineasVentaAlmacen } from './lineas-producto/lineas-venta-almacen';

describe('Panel contextual y recotizacion de H5-4', () => {
  it('expone el aviso de recotizacion al cambiar el contexto', () => {
    TestBed.configureTestingModule({ providers: [LineasVentaAlmacen, { provide: VentaService, useValue: { cotizar: vi.fn().mockReturnValue(of({ items: [], subtotal: 10 })) } }] });
    const almacen = TestBed.inject(LineasVentaAlmacen);
    almacen.agregarLinea({ variante_id: 7, cantidad: 1, etiqueta: 'Pieza' });
    expect(almacen.avisoRecotizacion()).toBeNull();
    almacen.establecerContexto(null, 18);
    expect(almacen.avisoRecotizacion()).toContain('Se recotiz');
  });
});
