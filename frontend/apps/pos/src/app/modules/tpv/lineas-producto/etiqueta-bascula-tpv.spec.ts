import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { VentaService } from '@nianva/domain-tpv';
import { ToastService } from '@nianva/ui-shared';
import { Observable, of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { ALTA_RAPIDA_PRODUCTO } from '../../../core/alta-rapida/alta-rapida-producto.token';
import { BUSCADOR_PRESENTACION, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../core/buscadores-entidad.tokens';
import { BuscadorLineaProductoComponent } from './buscador-linea-producto.component';

// D5 (D22): una etiqueta de báscula llega con su cantidad; la línea entra con ese peso y no con 1.

const bistec = {
  variante_id: 7, producto_nombre: 'Bistec de res', presentacion_id: null, presentacion_nombre: null, factor: '1.000',
};

function crear(respuesta: Observable<unknown>) {
  const warn = vi.fn();
  const error = vi.fn();
  const abrir = vi.fn(() => of(null));
  TestBed.configureTestingModule({
    providers: [
      { provide: BUSCADOR_PRODUCTO, useValue: { obtener: () => of(null) } },
      { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: () => of([]) } },
      { provide: BUSCADOR_PRESENTACION, useValue: { hijosDe: () => of([]) } },
      { provide: VentaService, useValue: { resolverCodigo: () => respuesta } },
      { provide: ToastService, useValue: { error, warn, success: vi.fn() } },
      { provide: ALTA_RAPIDA_PRODUCTO, useValue: { disponible: () => true, abrir } },
    ],
  });
  const fixture = TestBed.createComponent(BuscadorLineaProductoComponent);
  fixture.componentRef.setInput('presentacionesHabilitadas', true);
  fixture.detectChanges();
  const agregar = vi.fn();
  fixture.componentInstance.agregada.subscribe(agregar);

  return { componente: fixture.componentInstance, agregar, warn, error, abrir };
}

describe('BuscadorLineaProductoComponent · etiqueta de báscula', () => {
  it('agrega la línea con la cantidad de la etiqueta', () => {
    const { componente, agregar } = crear(of({ ...bistec, cantidad: '1.250', stock_actual: '20.000' }));

    componente.escanearCodigo('2100123012508');

    expect(agregar).toHaveBeenCalledWith({ variante_id: 7, cantidad: 1.25, etiqueta: 'Bistec de res', stockDisponible: 20 });
  });

  it('si el peso pasa la existencia avisa y no agrega', () => {
    const { componente, agregar, warn } = crear(of({ ...bistec, cantidad: '1.250', stock_actual: '1.000' }));

    componente.escanearCodigo('2100123012508');

    expect(agregar).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalled();
  });

  it('una etiqueta inválida muestra el error y no ofrece el alta rápida', () => {
    const rechazo = new HttpErrorResponse({
      status: 422,
      error: { error_code: 'etiqueta_bascula_invalida', motivo: 'plu', message: 'No hay un producto activo con el PLU 999 de la etiqueta de báscula.' },
    });
    const { componente, error, abrir } = crear(throwError(() => rechazo));

    componente.escanearCodigo('2100999012504');

    expect(abrir).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith('No hay un producto activo con el PLU 999 de la etiqueta de báscula.');
  });
});
