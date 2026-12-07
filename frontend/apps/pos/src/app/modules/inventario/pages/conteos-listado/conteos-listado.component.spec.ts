import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { Subject, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ConteoInventarioListadoService } from '@nianva/domain-inventario';
import { ConteosListadoComponent } from './conteos-listado.component';

const respuesta = {
  data: [{ id: '1', folio: 'Primero', estado: 'aplicado' }],
  filtrosAplicados: {},
  meta: { total: 1, page: 1, rows: 25, filtros_aplicados: {}, permisos: {} },
};

describe('ConteosListadoComponent', () => {
  let listar: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    listar = vi.fn(() => of(respuesta));
    TestBed.configureTestingModule({
      imports: [ConteosListadoComponent],
      providers: [
        provideRouter([]),
        { provide: ConteoInventarioListadoService, useValue: { listar } },
        { provide: REGISTRO_NAVEGACION, useValue: [{ clave: 'conteos-inventario', ruta: 'inventario', nombre: 'Conteos', icono: 'pi pi-list' }] },
      ],
    });
  });

  function crear() {
    const fixture = TestBed.createComponent(ConteosListadoComponent);
    fixture.detectChanges();

    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('carga la primera pagina al iniciar', () => {
    const { el } = crear();

    expect(listar).toHaveBeenCalledWith({
      page: 1, rows: 25, sortField: 'created_at', sortOrder: 'desc', filtros: { filtro_estado: '' },
    });
    expect(el.textContent).toContain('Primero');
  });

  it('busca desde la primera pagina con q', () => {
    const { fixture } = crear();

    fixture.componentInstance['buscar']('abc');

    expect(listar).toHaveBeenLastCalledWith(expect.objectContaining({
      page: 1, rows: 25, filtros: { filtro_estado: '', q: 'abc' },
    }));
  });

  it('lee filtros de la URL y escribe los cambios', () => {
    const ruta = TestBed.inject(ActivatedRoute);
    Object.defineProperty(ruta.snapshot, 'queryParamMap', {
      value: convertToParamMap({ q: 'previo', filtro_estado: '' }),
    });
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const { fixture } = crear();

    expect(listar).toHaveBeenCalledWith(expect.objectContaining({ filtros: { q: 'previo', filtro_estado: '' } }));
    fixture.componentInstance['cambiarEstado']('');
    expect(navegar).toHaveBeenCalledWith([], expect.objectContaining({
      queryParams: expect.objectContaining({ q: 'previo', filtro_estado: '' }), replaceUrl: true,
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
