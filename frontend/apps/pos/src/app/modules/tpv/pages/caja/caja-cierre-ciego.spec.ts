import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { urlApi } from '@nianva/core-http';
import { CajaActual, CajaService, CajaSesion, GastoService } from '@nianva/domain-tpv';
import { ImpresionService } from '@nianva/ui-print';
import { ToastService } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { impresoDeCorte } from '../../../../core/impresos/impresos-desde-servidor';
import { ulidDePrueba } from '../../../../testing/ulid-de-prueba';
import { InicioService } from '@nianva/domain-nucleo';

import { InicioComponent } from '../../../nucleo/pages/inicio/inicio.component';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { PanelCajaVentaComponent } from '../../complementarios/panel-caja-venta.component';
import { CajaComponent } from './caja.component';
import { ConsolidadoCajaComponent } from './consolidado-caja.component';

/**
 * D25: con el cierre ciego el servidor omite el esperado y la diferencia. La pantalla no los
 * muestra (ni en cero): solo pide y presenta lo contado.
 */
const sesion: CajaSesion = {
  id: ulidDePrueba(1), folio: 'C-1-1', sucursal_id: 1, usuario_id: 1, monto_apertura: '100.00', monto_cierre: null,
  fecha_apertura: '2026-12-08T10:00:00.000000Z', fecha_cierre: null, estado: 'abierta',
} as CajaSesion;

async function crearCaja(estado: CajaActual) {
  await TestBed.configureTestingModule({
    imports: [CajaComponent],
    providers: [
      provideAnimationsAsync(), provideRouter([]),
      { provide: CajaService, useValue: { actual: vi.fn(() => of(estado)), abrir: vi.fn(), cerrar: vi.fn() } },
      { provide: GastoService, useValue: { listar: vi.fn(() => of([])), registrar: vi.fn() } },
      { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(CajaComponent);
  fixture.detectChanges();
  return fixture;
}

describe('Cierre ciego (D25)', () => {
  it('con la caja abierta pide el conteo sin mostrar el teórico, la diferencia ni el acumulado', async () => {
    const fixture = await crearCaja({
      sesion,
      resumen: { ventas_count: 2, total_ventas: null, total_gastos: '0.00', metodos: [{ metodo_pago_id: 1, nombre: 'Efectivo' }] },
      permisos: { abrir: true, cerrar: true, gastos_ver: false, gastos_crear: false },
    });
    const pantalla = fixture.nativeElement as HTMLElement;
    const campo = pantalla.querySelector<HTMLInputElement>('#caja-conteo-1');
    if (!campo) throw new Error('Falta el campo de conteo');
    campo.value = '120';
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(pantalla.textContent).not.toMatch(/Teórico|Diferencia|Total acumulado/);
    expect(pantalla.textContent).toContain('Contado · Efectivo');
    // Oculto, no en cero: ni el renglón ni un monto en su lugar.
    const primerPanel = pantalla.querySelector('.caja__panel dl') as HTMLElement;
    expect([...primerPanel.querySelectorAll('dt')].map((dt) => dt.textContent?.trim())).toEqual(['Abierta desde', 'Monto de apertura', 'Ventas de la sesión', 'Gastos']);
    expect([...primerPanel.querySelectorAll('dd')].map((dd) => dd.textContent?.trim()).slice(1)).toEqual(['$100.00', '2', '$0.00']);
  });

  it('el panel de caja del TPV no muestra el total de ventas ni un $0.00 en su lugar', async () => {
    await TestBed.configureTestingModule({
      imports: [PanelCajaVentaComponent],
      providers: [
        provideAnimationsAsync(), provideRouter([]),
        { provide: CajaService, useValue: { actual: vi.fn(() => of({ sesion, resumen: { ventas_count: 2, total_ventas: null, total_gastos: '15.00' }, permisos: { abrir: true, cerrar: true, gastos_ver: false, gastos_crear: false } })) } },
        { provide: GastoService, useValue: { listar: vi.fn(() => of([])) } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(PanelCajaVentaComponent);
    fixture.componentInstance['abrir']();
    fixture.detectChanges();
    const datos = (fixture.nativeElement as HTMLElement).querySelector('dl') as HTMLElement;

    expect([...datos.querySelectorAll('dt')].map((dt) => dt.textContent?.trim())).toEqual(['Caja', 'Gastos']);
    expect([...datos.querySelectorAll('dd')].map((dd) => dd.textContent?.trim())).toEqual(['C-1-1', '$15.00']);
  });

  it('Inicio muestra las ventas de la caja sin su total', async () => {
    await TestBed.configureTestingModule({
      imports: [InicioComponent],
      providers: [
        ...proveedoresDePantalla(), provideRouter([]),
        { provide: InicioService, useValue: { resumen: vi.fn(() => of({ ventas_hoy: { cantidad: 0, total: '0.00' }, apartados_por_vencer: [] })) } },
        { provide: CajaService, useValue: { actual: vi.fn(() => of({ sesion, resumen: { ventas_count: 5, total_ventas: null, total_gastos: '0.00' }, permisos: { abrir: false, cerrar: true, gastos_ver: false, gastos_crear: false } })) } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(InicioComponent);
    fixture.detectChanges();
    const renglon = [...(fixture.nativeElement as HTMLElement).querySelectorAll('p')].find((p) => p.textContent?.includes('5 ventas'));

    expect(renglon?.textContent?.trim()).toBe('5 ventas');
  });

  it('al cerrar presenta solo lo contado, sin ventas del sistema, diferencia ni desglose del teórico', async () => {
    const fixture = await crearCaja({ sesion: null, resumen: null, permisos: { abrir: true, cerrar: true, gastos_ver: false, gastos_crear: false } });
    const componente = fixture.componentInstance as unknown as {
      cajaRecienCerrada: { set(valor: unknown): void };
      desgloseCierre: { set(valor: unknown): void };
    };
    componente.cajaRecienCerrada.set({
      ...sesion, estado: 'cerrada', monto_cierre: '120.00', fecha_cierre: '2026-12-08T18:00:00.000000Z',
      metodos: [{ metodo_pago_id: 1, nombre: 'Efectivo', monto_contado: '120.00' }],
    });
    componente.desgloseCierre.set({ total_gastos: '0.00', total_abonos_cxc: '0.00', total_recargas_gc: '0.00', total_pagos_cxp: '0.00' });
    fixture.detectChanges();
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('Caja cerrada');
    expect(texto).toMatch(/Total contado.*120\.00/);
    expect(texto).not.toMatch(/Ventas del sistema|Diferencia|Teórico|Desglose del total teórico/);
  });

  it('el impreso del corte ciego trae solo las columnas y totales de lo contado', () => {
    const impreso = impresoDeCorte({
      encabezado: { empresa: 'Comercio', sucursal: 'Centro', folio: 'C-1-1' },
      lineas: [{ nombre: 'Efectivo', monto_contado: '120.00' }],
      totales: { monto_contado: '120.00' },
      pie: { mensaje_ticket: null },
    } as unknown as Parameters<typeof impresoDeCorte>[0]);

    expect(impreso.tabla?.columnas.map((columna) => columna.titulo)).toEqual(['Método', 'Contado']);
    expect(impreso.tabla?.filas).toEqual([[{ texto: 'Efectivo' }, { dinero: '120.00' }]]);
    expect(impreso.totales.map((renglon) => renglon.etiqueta)).toEqual(['Total contado']);
  });

  it('el consolidado sin el esperado no muestra ni imprime teórico ni diferencia', async () => {
    const imprimir = vi.fn();
    await TestBed.configureTestingModule({
      imports: [ConsolidadoCajaComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([]), { provide: ImpresionService, useValue: { imprimir } }],
    }).compileComponents();
    const fixture = TestBed.createComponent(ConsolidadoCajaComponent);
    fixture.detectChanges();
    const fecha = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    fecha.value = '2026-11-26';
    fecha.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find((boton) => boton.textContent?.trim() === 'Consolidar')?.click();
    TestBed.inject(HttpTestingController).expectOne(urlApi('/caja/consolidado')).flush({ data: {
      encabezado: { empresa: 'Comercio', sucursal: 'Centro', folio: 'original' }, fecha_operativa: '2026-11-26', total_contado: '101.00',
      documentos: [{ id: 'original', original_id: null, supervisor_apertura: null, fecha_cierre: '2026-11-26T17:00:00Z', total_contado: '101.00',
        cortes: [{ id: 'c1', terminal: 'Caja 1', folio: 'C-1', monto_contado: '101.00' }] }],
    } });
    fixture.detectChanges();
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toMatch(/Contado.*101\.00/);
    expect(texto).not.toMatch(/Teórico|Diferencia/);

    Array.from(fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find((boton) => boton.textContent?.trim() === 'Imprimir comprobante')?.click();
    const [documento] = imprimir.mock.calls[0];
    expect(documento.tabla.columnas.map((columna: { titulo: string }) => columna.titulo)).toEqual(['Documento / corte', 'Contado']);
    expect(documento.tabla.filas[1]).toEqual([{ texto: 'Caja 1', detalle: 'C-1' }, { dinero: '101.00' }]);
    expect(documento.totales.map((renglon: { etiqueta: string }) => renglon.etiqueta)).toEqual(['Total contado']);
  });
});
