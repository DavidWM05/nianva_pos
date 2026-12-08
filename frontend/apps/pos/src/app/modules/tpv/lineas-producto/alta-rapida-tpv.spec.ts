import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { VentaService } from '@nianva/domain-tpv';
import { ToastService } from '@nianva/ui-shared';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { ALTA_RAPIDA_PRODUCTO, ProductoRapidoCreado } from '../../../core/alta-rapida/alta-rapida-producto.token';
import { BUSCADOR_PRESENTACION, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../core/buscadores-entidad.tokens';
import { BuscadorLineaProductoComponent } from './buscador-linea-producto.component';

// D4 (D15, D17): un código que el TPV no encuentra abre el alta rápida con el código prellenado;
// al guardar, la línea entra al carrito. Sin el permiso o la concesión, queda el aviso de siempre.

const inventariable: ProductoRapidoCreado = {
  id: 90, variante_id: 91, nombre: 'Agua 1 L', tipo: 'inventariable', codigo_barras: '750999', precio_venta: '12.00', existencia: '5.000',
};

function crear(disponible: boolean, resultado: ProductoRapidoCreado | null) {
  const abrir = vi.fn(() => of(resultado));
  const error = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      { provide: BUSCADOR_PRODUCTO, useValue: { obtener: () => of(null) } },
      { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: () => of([]) } },
      { provide: BUSCADOR_PRESENTACION, useValue: { hijosDe: () => of([]) } },
      { provide: VentaService, useValue: { resolverCodigo: () => throwError(() => new HttpErrorResponse({ status: 404 })) } },
      { provide: ToastService, useValue: { error, warn: vi.fn(), success: vi.fn() } },
      { provide: ALTA_RAPIDA_PRODUCTO, useValue: { disponible: () => disponible, abrir } },
    ],
  });
  const fixture = TestBed.createComponent(BuscadorLineaProductoComponent);
  fixture.componentRef.setInput('presentacionesHabilitadas', true);
  fixture.detectChanges();
  const agregar = vi.fn();
  fixture.componentInstance.agregada.subscribe(agregar);

  return { componente: fixture.componentInstance, abrir, agregar, error };
}

describe('BuscadorLineaProductoComponent · alta rápida', () => {
  it('un código desconocido abre el alta con el código y agrega la línea creada', () => {
    const { componente, abrir, agregar } = crear(true, inventariable);

    componente.escanearCodigo(' 750999 ');

    expect(abrir).toHaveBeenCalledWith({ codigo: '750999', conExistencia: true });
    expect(agregar).toHaveBeenCalledWith({ variante_id: 91, cantidad: 1, etiqueta: 'Agua 1 L', stockDisponible: 5 });
  });

  it('un servicio entra sin tope de existencia', () => {
    const { componente, agregar } = crear(true, { ...inventariable, tipo: 'servicio', existencia: null });

    componente.escanearCodigo('COPIA');

    expect(agregar).toHaveBeenCalledWith({ variante_id: 91, cantidad: 1, etiqueta: 'Agua 1 L', stockDisponible: undefined });
  });

  it('si se cancela no agrega nada', () => {
    const { componente, agregar } = crear(true, null);

    componente.escanearCodigo('750999');

    expect(agregar).not.toHaveBeenCalled();
  });

  it('sin alta rápida disponible queda el aviso de código no encontrado', () => {
    const { componente, abrir, error } = crear(false, inventariable);

    componente.escanearCodigo('750999');

    expect(abrir).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalled();
  });

  it('una búsqueda sin resultados abre el alta con el nombre buscado', () => {
    const { componente, abrir, agregar } = crear(true, inventariable);

    componente.darDeAlta({ nombre: 'Agua' });

    expect(abrir).toHaveBeenCalledWith({ nombre: 'Agua', conExistencia: true });
    expect(agregar).toHaveBeenCalled();
  });
});
