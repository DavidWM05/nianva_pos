import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { ConfirmDialogService, ToastService } from '@nianva/ui-shared';
import { Subject, of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { MotivoAjusteListadoService, MotivoAjusteService } from '@nianva/domain-inventario';
import { MotivosAjusteListadoComponent } from './motivos-ajuste-listado.component';

const respuesta = {
  data: [{ id: 1, nombre: 'Primero', tipo: 'merma', activo: true }],
  filtrosAplicados: {},
  meta: { total: 1, page: 1, rows: 25, filtros_aplicados: {}, permisos: { crear: true, editar: true, eliminar: true } },
};

describe('MotivosAjusteListadoComponent', () => {
  let listar: ReturnType<typeof vi.fn>;
  let desactivar: ReturnType<typeof vi.fn>;
  let reactivar: ReturnType<typeof vi.fn>;
  let confirmar: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    listar = vi.fn(() => of(respuesta));
    desactivar = vi.fn(() => of({ ...respuesta.data[0], activo: false }));
    reactivar = vi.fn(() => of({ ...respuesta.data[0], activo: true }));
    confirmar = vi.fn(() => Promise.resolve(true));
    TestBed.configureTestingModule({
      imports: [MotivosAjusteListadoComponent],
      providers: [
        provideRouter([]),
        { provide: MotivoAjusteListadoService, useValue: { listar } },
        { provide: MotivoAjusteService, useValue: { desactivar, reactivar } },
        { provide: ConfirmDialogService, useValue: { confirm: confirmar } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: REGISTRO_NAVEGACION, useValue: [{ clave: 'motivos-ajuste', ruta: 'inventario', nombre: 'MotivosAjuste', icono: 'pi pi-list' }] },
      ],
    });
  });

  function crear() {
    const fixture = TestBed.createComponent(MotivosAjusteListadoComponent);
    fixture.detectChanges();

    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('carga la primera pagina al iniciar', () => {
    const { el } = crear();

    expect(listar).toHaveBeenCalledWith({
      page: 1, rows: 25, sortField: 'nombre', sortOrder: 'asc', filtros: { filtro_activo: '1' },
    });
    expect(el.textContent).toContain('Primero');
  });

  it('busca desde la primera pagina con q', () => {
    const { fixture } = crear();

    fixture.componentInstance['buscar']('abc');

    expect(listar).toHaveBeenLastCalledWith(expect.objectContaining({
      page: 1, rows: 25, filtros: { filtro_activo: '1', q: 'abc' },
    }));
  });

  it('lee filtros de la URL y escribe los cambios', () => {
    const ruta = TestBed.inject(ActivatedRoute);
    Object.defineProperty(ruta.snapshot, 'queryParamMap', {
      value: convertToParamMap({ q: 'previo', filtro_activo: '' }),
    });
    const navegar = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const { fixture } = crear();

    expect(listar).toHaveBeenCalledWith(expect.objectContaining({ filtros: { q: 'previo', filtro_activo: '' } }));
    fixture.componentInstance['cambiarEstado']('');
    expect(navegar).toHaveBeenCalledWith([], expect.objectContaining({
      queryParams: expect.objectContaining({ q: 'previo', filtro_activo: '' }), replaceUrl: true,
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

  it('D28: sin inventario.editar solo deja ver: ni Nuevo, ni editar, ni desactivar', () => {
    listar.mockReturnValue(of({ ...respuesta, meta: { ...respuesta.meta, permisos: { crear: false, editar: false, eliminar: false } } }));
    const { fixture, el } = crear();

    const botones = Array.from(el.querySelectorAll('a, button')).map((b) => b.textContent?.trim() ?? '');
    expect(botones.some((texto) => texto.includes('Nuevo motivo'))).toBe(false);
    const acciones = fixture.componentInstance['columnas'].find((c) => c.tipo === 'acciones');
    expect(acciones?.tipo === 'acciones' ? acciones.acciones({ ...respuesta.data[0], tipo: 'merma', tipoTexto: 'Merma' }) : null)
      .toEqual([{ tipo: 'ver' }]);
  });

  it('D28: con inventario.editar ofrece Nuevo, editar y desactivar', () => {
    const { fixture, el } = crear();

    const botones = Array.from(el.querySelectorAll('a, button')).map((b) => b.textContent?.trim() ?? '');
    expect(botones.some((texto) => texto.includes('Nuevo motivo'))).toBe(true);
    const acciones = fixture.componentInstance['columnas'].find((c) => c.tipo === 'acciones');
    expect(acciones?.tipo === 'acciones' ? acciones.acciones({ ...respuesta.data[0], tipo: 'merma', tipoTexto: 'Merma' }) : null)
      .toEqual([{ tipo: 'ver' }, { tipo: 'editar' }, { tipo: 'estado', activo: true }]);
  });

  it('D28: muestra el tipo y filtra por él', () => {
    const { fixture, el } = crear();

    expect(el.textContent).toContain('Merma');
    fixture.componentInstance['cambiarTipo']('ajuste');
    expect(listar).toHaveBeenLastCalledWith(expect.objectContaining({ filtros: { filtro_activo: '1', filtro_tipo: 'ajuste' } }));
  });

  it('D28: desactiva tras confirmar y recarga', async () => {
    const { fixture } = crear();

    fixture.componentInstance['ejecutar']({ fila: { ...respuesta.data[0], tipo: 'merma', tipoTexto: 'Merma' }, accion: { tipo: 'estado' } as never });
    await Promise.resolve();

    expect(confirmar).toHaveBeenCalled();
    expect(desactivar).toHaveBeenCalledWith(1);
    expect(listar).toHaveBeenCalledTimes(2);
  });

  it('D28: un motivo inactivo ofrece Activar a quien edita', () => {
    const { fixture } = crear();

    const acciones = fixture.componentInstance['columnas'].find((c) => c.tipo === 'acciones');
    expect(acciones?.tipo === 'acciones' ? acciones.acciones({ ...respuesta.data[0], activo: false, tipo: 'merma', tipoTexto: 'Merma' }) : null)
      .toEqual([{ tipo: 'ver' }, { tipo: 'editar' }, { tipo: 'estado', activo: false }]);
  });

  it('D28: reactiva un motivo inactivo tras confirmar y recarga', async () => {
    const { fixture } = crear();
    const fila = { ...respuesta.data[0], activo: false, tipo: 'merma' as const, tipoTexto: 'Merma' };

    fixture.componentInstance['ejecutar']({ fila, accion: { tipo: 'estado' } as never });
    await Promise.resolve();

    expect(confirmar).toHaveBeenCalledWith(expect.objectContaining({ header: 'Reactivar motivo' }));
    expect(reactivar).toHaveBeenCalledWith(expect.objectContaining({ id: 1, nombre: 'Primero', tipo: 'merma' }));
    expect(desactivar).not.toHaveBeenCalled();
    expect(listar).toHaveBeenCalledTimes(2);
  });
});
