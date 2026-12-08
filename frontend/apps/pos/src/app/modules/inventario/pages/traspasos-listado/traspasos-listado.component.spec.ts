import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { TraspasoListadoService, TraspasoService } from '@nianva/domain-inventario';
import { Sesion, SesionActualService } from '@nianva/domain-sesion';
import proJson from '@nianva/domain-sesion/fixtures/pro.json';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { Subject, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TraspasosListadoComponent } from './traspasos-listado.component';

// C4: el listado de traspasos con filtros en la URL (estado, origen y destino) y el filtro rápido
// «En tránsito hacia mi sucursal». La sucursal del usuario sale de la sesión.

const fila = {
  id: '01JTRASPASO0000000000000001', folio: 'TR-1-7', estado: 'en_transito', sucursal_origen_id: 1, sucursal_destino_id: 301,
  sucursal_origen_nombre: 'Centro', sucursal_destino_nombre: 'Sucursal principal', enviado_en: '2026-12-07T10:00:00Z',
  recibido_en: null, cancelado_en: null, enviado_por_nombre: 'Elena', recibido_por_nombre: null, cancelado_por_nombre: null,
};
const respuesta = {
  data: [fila],
  filtrosAplicados: {},
  meta: { total: 1, page: 1, rows: 25, filtros_aplicados: {}, permisos: {} },
};
const sucursales = [{ id: 1, nombre: 'Centro' }, { id: 301, nombre: 'Sucursal principal' }];

describe('TraspasosListadoComponent', () => {
  let listar: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    listar = vi.fn(() => of(respuesta));
    TestBed.configureTestingModule({
      imports: [TraspasosListadoComponent],
      providers: [
        provideRouter([]),
        { provide: TraspasoListadoService, useValue: { listar } },
        { provide: TraspasoService, useValue: { sucursales: () => of(sucursales) } },
        { provide: REGISTRO_NAVEGACION, useValue: [{ clave: 'traspasos-inventario', ruta: 'inventario/traspasos', nombre: 'Traspasos', icono: 'pi pi-arrow-right-arrow-left' }] },
      ],
    });
  });

  function crear(permisos = ['inventario.ver', 'inventario.traspasar']) {
    TestBed.inject(SesionActualService).establecer({
      ...proJson.data, permisos, tpv: proJson.data.tpv as Sesion['tpv'], licencia: proJson.data.licencia as Sesion['licencia'],
    });
    const fixture = TestBed.createComponent(TraspasosListadoComponent);
    fixture.detectChanges();

    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('carga los más recientes y pinta folio, estado, origen y destino', () => {
    const { el } = crear();

    expect(listar).toHaveBeenCalledWith({
      page: 1, rows: 25, sortField: 'enviado_en', sortOrder: 'desc', filtros: { filtro_estado: '' },
    });
    for (const texto of ['TR-1-7', 'En tránsito', 'Centro', 'Sucursal principal']) {
      expect(el.textContent).toContain(texto);
    }
  });

  it('«En tránsito hacia mi sucursal» filtra por estado y por la sucursal del usuario como destino', () => {
    const { fixture, el } = crear();
    const rapido = () => [...el.querySelectorAll('button')].find((boton) => boton.textContent?.includes('En tránsito hacia mi sucursal'));
    expect(rapido()?.getAttribute('aria-pressed')).toBe('false');

    rapido()?.click();
    fixture.detectChanges();

    expect(listar).toHaveBeenLastCalledWith(expect.objectContaining({
      page: 1, filtros: { filtro_estado: 'en_transito', filtro_sucursal_destino_id: '301' },
    }));
    expect(rapido()?.getAttribute('aria-pressed')).toBe('true');

    rapido()?.click();
    expect(listar).toHaveBeenLastCalledWith(expect.objectContaining({ filtros: { filtro_estado: '', filtro_sucursal_destino_id: undefined } }));
  });

  it('los filtros de origen y destino ofrecen las sucursales del negocio por nombre', () => {
    const { fixture } = crear();
    const componente = fixture.componentInstance as unknown as {
      opcionesSucursal: () => { label: string; value: string }[];
      cambiarOrigen: (valor: string | null) => void;
    };

    expect(componente.opcionesSucursal()).toEqual([
      { label: 'Todas', value: '' }, { label: 'Centro', value: '1' }, { label: 'Sucursal principal', value: '301' },
    ]);
    componente.cambiarOrigen('1');
    expect(listar).toHaveBeenLastCalledWith(expect.objectContaining({ filtros: { filtro_estado: '', filtro_sucursal_origen_id: '1' } }));
  });

  it('lee filtros de la URL y escribe los cambios', () => {
    const ruta = TestBed.inject(ActivatedRoute);
    Object.defineProperty(ruta.snapshot, 'queryParamMap', {
      value: convertToParamMap({ q: 'previo', filtro_estado: 'en_transito', filtro_sucursal_destino_id: '301' }),
    });
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const { fixture } = crear();

    expect(listar).toHaveBeenCalledWith(expect.objectContaining({
      filtros: { q: 'previo', filtro_estado: 'en_transito', filtro_sucursal_destino_id: '301' },
    }));
    fixture.componentInstance['cambiarEstado']('recibido');
    expect(navegar).toHaveBeenCalledWith([], expect.objectContaining({
      queryParams: expect.objectContaining({ q: 'previo', filtro_estado: 'recibido', filtro_sucursal_destino_id: '301' }), replaceUrl: true,
    }));
  });

  it('sin permiso de traspasar no ofrece el nuevo traspaso', () => {
    expect(crear(['inventario.ver']).el.querySelector('ui-btn-crear')).toBeNull();
  });

  it('con permiso de traspasar ofrece el nuevo traspaso', () => {
    expect(crear().el.querySelector('ui-btn-crear')).not.toBeNull();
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
