import { PrecioEscalonService } from '@nianva/domain-precios';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { SesionActualService } from '@nianva/domain-sesion';
import { CajaActual, CajaService, GastoService, VentaService } from '@nianva/domain-tpv';
import { of, Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { BUSCADOR_PRESENTACION, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../core/buscadores-entidad.tokens';
import { VentaEnCursoService } from '../venta-en-curso.service';
import { ConsultaPrecioVentaComponent } from './consulta-precio-venta.component';
import { PanelCajaVentaComponent } from './panel-caja-venta.component';

const caja: CajaActual = {
  sesion: { id: 'caja-1', folio: 'C-1', sucursal_id: 1, usuario_id: 1, monto_apertura: '0.00', monto_cierre: null, total_ventas_sistema: null, diferencia: null, fecha_apertura: '2026-12-03T10:00:00Z', fecha_cierre: null, estado: 'abierta' },
  resumen: { ventas_count: 2, total_ventas: '100.00', total_gastos: '10.00' },
  permisos: { abrir: true, cerrar: true, gastos_ver: true, gastos_crear: true },
};

async function crearConsulta(mostrarExistencias = true) {
  const cotizar = vi.fn().mockReturnValue(of({ items: [{ precio_unitario: '25.00' }], subtotal: '25.00' }));
  await TestBed.configureTestingModule({
    imports: [ConsultaPrecioVentaComponent],
    providers: [
      provideAnimationsAsync(),
      provideRouter([]),
      { provide: SesionActualService, useValue: { sesion: signal({ tpv: { mostrar_existencias: mostrarExistencias } }).asReadonly() } },
      { provide: VentaEnCursoService, useValue: { clienteId: () => null, listaPrecioId: () => null } },
      { provide: VentaService, useValue: { cotizar } },
      { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn(), obtener: vi.fn().mockReturnValue(of({ id: 1, nombre: 'Producto' })) } },
      { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([{ id: 2, nombre: 'Grande', stock_actual: 5 }])) } },
      { provide: BUSCADOR_PRESENTACION, useValue: { hijosDe: vi.fn().mockReturnValue(of([{ id: 3, nombre: 'Caja', factor: '12.000' }])) } },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(ConsultaPrecioVentaComponent);
  return { fixture, cotizar };
}

describe('Consulta de precio H5-6', () => {
  it('no modifica el carrito hasta pulsar Agregar', async () => {
    const { fixture } = await crearConsulta();
    const componente = fixture.componentInstance;
    const emitida = vi.fn();
    componente.lineaAgregada.subscribe(emitida);
    componente['onProducto'](1);
    componente['onVariante'](2);
    expect(emitida).not.toHaveBeenCalled();
    componente['agregar']();
    expect(emitida).toHaveBeenCalledWith(expect.objectContaining({ variante_id: 2, cantidad: 1 }));
  });

  it('recotiza al cambiar presentación y cantidad y manda presentacion_id', async () => {
    const { fixture, cotizar } = await crearConsulta();
    const componente = fixture.componentInstance;
    componente['onProducto'](1);
    componente['onVariante'](2);
    componente['onPresentacion']({ id: 3, nombre: 'Caja', factor: '12.000' });
    componente['onCantidad'](4);
    expect(cotizar).toHaveBeenNthCalledWith(1, [{ variante_id: 2, cantidad: 1 }], { cliente_id: null, lista_precio_id: null });
    expect(cotizar).toHaveBeenNthCalledWith(2, [{ variante_id: 2, cantidad: 1, presentacion_id: 3 }], { cliente_id: null, lista_precio_id: null });
    expect(cotizar).toHaveBeenNthCalledWith(3, [{ variante_id: 2, cantidad: 4, presentacion_id: 3 }], { cliente_id: null, lista_precio_id: null });
  });

  it('oculta la existencia si el TPV no la tiene habilitada', async () => {
    const { fixture } = await crearConsulta(false);
    fixture.componentInstance['onProducto'](1);
    fixture.componentInstance['onVariante'](2);
    fixture.componentInstance.visible.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('[role="dialog"]')?.textContent).not.toContain('Existencia');
  });

  it('muestra la existencia si el TPV la tiene habilitada', async () => {
    const { fixture } = await crearConsulta(true);
    fixture.componentInstance['onProducto'](1);
    fixture.componentInstance['onVariante'](2);
    fixture.componentInstance.visible.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain('Existencia');
  });

  it('muestra los escalones de la variante en la consulta de precio', async () => {
    TestBed.overrideProvider(SesionActualService, {
      useValue: {
        sesion: signal({ permisos: ['reglas_precio.ver'] }),
        concedida: () => true,
      },
    });
    TestBed.overrideProvider(PrecioEscalonService, {
      useValue: { listar: () => of([{ cantidad_minima: '12.000', precio: '8.50' }]) },
    });
    const { fixture } = await crearConsulta();
    fixture.componentInstance.onProducto(1);
    fixture.componentInstance.onVariante(2);
    fixture.componentInstance.visible.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(document.querySelector('[role="dialog"]')?.textContent).toContain('Desde 12: $8.50');
  });

  it('proyecta las acciones como hijo directo del modal', async () => {
    const { fixture } = await crearConsulta();
    fixture.componentInstance['onProducto'](1);
    fixture.componentInstance['onVariante'](2);
    fixture.componentInstance.visible.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    const acciones = document.querySelector('.ui-modal [acciones]');
    expect(acciones).not.toBeNull();
    expect(acciones?.closest('.consulta-precio')).toBeNull();
  });
});

describe('Panel de caja H5-6', () => {
  async function crear(permisos: CajaActual['permisos'], actual = vi.fn().mockReturnValue(of({ ...caja, permisos })), autoAbrir = true) {
    const listar = vi.fn().mockReturnValue(of([{ id: 'g-1', descripcion: 'Luz', monto: '10.00' }]));
    await TestBed.configureTestingModule({
      imports: [PanelCajaVentaComponent],
      providers: [
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: CajaService, useValue: { actual } },
        { provide: GastoService, useValue: { listar } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(PanelCajaVentaComponent);
    if (autoAbrir) fixture.componentInstance['abrir']();
    fixture.detectChanges();
    return { fixture, listar };
  }

  it('consulta gastos solo cuando la caja lo permite', async () => {
    const { listar } = await crear({ abrir: true, cerrar: false, gastos_ver: false, gastos_crear: false });
    expect(listar).not.toHaveBeenCalled();
  });

  it('muestra los enlaces permitidos en el DOM', async () => {
    const { fixture } = await crear({ abrir: true, cerrar: true, gastos_ver: true, gastos_crear: true });
    expect(fixture.nativeElement.textContent).toContain('Registrar gasto en Caja');
    expect(fixture.nativeElement.textContent).toContain('Ir al cierre de caja');
  });

  it('oculta los enlaces sin permiso en el DOM', async () => {
    const { fixture } = await crear({ abrir: true, cerrar: false, gastos_ver: true, gastos_crear: false });
    expect(fixture.nativeElement.textContent).not.toContain('Registrar gasto en Caja');
    expect(fixture.nativeElement.textContent).not.toContain('Ir al cierre de caja');
  });

  it('carga resumen y gastos con permiso de caja', async () => {
    const { fixture, listar } = await crear({ abrir: true, cerrar: true, gastos_ver: true, gastos_crear: true });
    expect(listar).toHaveBeenCalledWith('caja-1');
    expect(fixture.componentInstance['estado']()?.resumen?.total_ventas).toBe('100.00');
  });

  it('muestra skeleton mientras carga y error con Reintentar', async () => {
    const respuesta = new Subject<CajaActual>();
    const actual = vi.fn().mockReturnValueOnce(respuesta.asObservable()).mockReturnValueOnce(of(caja));
    const { fixture } = await crear(caja.permisos, actual, false);
    fixture.componentInstance['abrir']();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('ui-skeleton')).not.toBeNull();
    respuesta.error(new Error('falla'));
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('No se pudo cargar la caja.');
    expect(fixture.nativeElement.textContent).toContain('Reintentar');
    const reintentar = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === 'Reintentar');
    reintentar?.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('$100.00');
  });
});
