import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { Subject, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LoteInventarioListadoService } from '@nianva/domain-inventario';
import { LotesListadoComponent } from './lotes-listado.component';

const respuesta = {
  data: [{ id: '01', codigo: 'Primero', producto_nombre: 'Producto', cantidad: '1.000', fecha_caducidad: '2027-11-30', caducidad_precision: 'mes' }],
  filtrosAplicados: {},
  meta: { total: 1, page: 1, rows: 25, filtros_aplicados: {}, permisos: {} },
};

describe('LotesListadoComponent', () => {
  let listar: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    listar = vi.fn(() => of(respuesta));
    TestBed.configureTestingModule({
      imports: [LotesListadoComponent],
      providers: [
        provideRouter([]),
        { provide: LoteInventarioListadoService, useValue: { listar } },
        { provide: REGISTRO_NAVEGACION, useValue: [{ clave: 'lotes-inventario', ruta: 'inventario', nombre: 'Lotes', icono: 'pi pi-list' }] },
      ],
    });
  });

  function crear() {
    const fixture = TestBed.createComponent(LotesListadoComponent);
    fixture.detectChanges();

    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('carga la primera pagina al iniciar', () => {
    const { el } = crear();

    expect(listar).toHaveBeenCalledWith({
      page: 1, rows: 25, sortField: 'fecha_caducidad', sortOrder: 'asc', filtros: {},
    });
    expect(el.textContent).toContain('Primero');
    expect(el.textContent).toContain('11/2027');
  });

  it('busca desde la primera pagina con q', () => {
    const { fixture } = crear();

    fixture.componentInstance['buscar']('abc');

    expect(listar).toHaveBeenLastCalledWith(expect.objectContaining({
      page: 1, rows: 25, filtros: { q: 'abc' },
    }));
  });

  it('lee filtros de la URL y escribe los cambios', () => {
    const ruta = TestBed.inject(ActivatedRoute);
    Object.defineProperty(ruta.snapshot, 'queryParamMap', {
      value: convertToParamMap({ q: 'previo', filtro_por_caducar: '1' }),
    });
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const { fixture } = crear();

    expect(listar).toHaveBeenCalledWith(expect.objectContaining({ filtros: { q: 'previo', filtro_por_caducar: '1' } }));
    fixture.componentInstance['cambiarEstado']('por_caducar');
    expect(navegar).toHaveBeenCalledWith([], expect.objectContaining({
      queryParams: expect.objectContaining({ q: 'previo', filtro_por_caducar: '1' }), replaceUrl: true,
    }));
  });

  it('si la carga falla, muestra el error con Reintentar', () => {
    const fallo = new Subject<never>();
    listar.mockReturnValueOnce(fallo);
    const { fixture, el } = crear();

    fallo.error(new Error('500'));
    fixture.detectChanges();

    expect(el.querySelector('[role="alert"]')).not.toBeNull();
    const boton = Array.from(el.querySelectorAll('button')).find(
      (elemento) => elemento.textContent?.trim() === 'Reintentar',
    );
    expect(boton).toBeDefined();
    boton?.click();
    expect(listar).toHaveBeenCalledTimes(2);
  });
});
