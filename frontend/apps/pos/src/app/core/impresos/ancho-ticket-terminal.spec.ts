import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { Apartado, ApartadoService } from '@nianva/domain-apartados';
import { ProductoService, TraspasoService } from '@nianva/domain-inventario';
import { Sesion, SesionActualService } from '@nianva/domain-sesion';
import proJson from '@nianva/domain-sesion/fixtures/pro.json';
import { CajaService, GastoService, MetodoPagoService, Venta, VentaService } from '@nianva/domain-tpv';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { AuditLogSource, ConfirmDialogService, ToastService } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { ApartadosRegistroComponent } from '../../modules/apartados/pages/apartados-registro/apartados-registro.component';
import { TraspasoRegistroComponent } from '../../modules/inventario/traspasos/traspaso-registro.component';
import { CajaComponent } from '../../modules/tpv/pages/caja/caja.component';
import { VentaDetalleComponent } from '../../modules/tpv/pages/venta-detalle/venta-detalle.component';
import { BUSCADOR_CLIENTE, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../buscadores-entidad.tokens';
import { proveedoresDePantalla } from '../../testing/proveedores-pantalla';
import { ulidDePrueba } from '../../testing/ulid-de-prueba';
import { AnchoTicketTerminalService } from './ancho-ticket-terminal.service';
import { ImprimirDocumentoService } from './imprimir-documento.service';

// D26: todos los tickets usan el papel de la impresora de la terminal (formato_impresion de la
// configuración del TPV en la sesión), ya no una preferencia guardada en el navegador.

/* eslint-disable @typescript-eslint/no-empty-function */
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver;
}
/* eslint-enable @typescript-eslint/no-empty-function */

type Formato = 'carta' | '58mm' | '80mm';

function terminalCon(formato: Formato | null): void {
  const sesion = TestBed.inject(SesionActualService);
  if (formato === null) {
    sesion.limpiar();
    return;
  }
  sesion.establecer({
    ...proJson.data,
    tpv: { ...(proJson.data.tpv as Sesion['tpv']), formato_impresion: formato } as Sesion['tpv'],
    licencia: proJson.data.licencia as Sesion['licencia'],
  });
}

const impresionFalsa = () => ({ disponible: true, imprimiendo: signal(false), imprimir: vi.fn(() => of(undefined)) });
const boton = (raiz: HTMLElement, texto: string) =>
  [...raiz.querySelectorAll<HTMLButtonElement>('button')].find((elemento) => elemento.textContent?.trim().includes(texto));

describe('AnchoTicketTerminalService (D26)', () => {
  it.each([
    ['58mm', 'ticket-58'],
    ['80mm', 'ticket-80'],
    ['carta', 'ticket-80'],
    [null, 'ticket-80'],
  ] as const)('con la terminal en %s, el ticket sale a %s', (formato, ancho) => {
    terminalCon(formato);

    expect(TestBed.inject(AnchoTicketTerminalService).ancho()).toBe(ancho);
  });

  it('no lee la preferencia vieja del navegador', () => {
    localStorage.setItem('nv-ancho-ticket', 'ticket-58');
    terminalCon('80mm');

    expect(TestBed.inject(AnchoTicketTerminalService).ancho()).toBe('ticket-80');
    localStorage.removeItem('nv-ancho-ticket');
  });
});

describe('Impresos con el ancho de la terminal (D26)', () => {
  it('el corte de caja', async () => {
    const impresion = impresionFalsa();
    const sesion = { id: ulidDePrueba(3), estado: 'abierta', monto_apertura: '0.00', fecha_apertura: '2026-11-20T12:00:00Z' };
    await TestBed.configureTestingModule({
      imports: [CajaComponent],
      providers: [
        provideAnimationsAsync(), provideRouter([]),
        { provide: ImprimirDocumentoService, useValue: impresion },
        { provide: CajaService, useValue: {
          actual: () => of({ sesion, resumen: { ventas_count: 0, total_ventas: '0.00', total_gastos: '0.00', metodos: [] }, permisos: { abrir: true, cerrar: true } }),
        } },
        { provide: GastoService, useValue: { listar: () => of([]) } },
        { provide: ToastService, useValue: { error: vi.fn(), success: vi.fn() } },
      ],
    }).compileComponents();
    terminalCon('58mm');
    const fixture = TestBed.createComponent(CajaComponent);
    fixture.detectChanges();

    fixture.componentInstance.imprimirCorte({ ...sesion, estado: 'cerrada' } as never);

    expect(impresion.imprimir).toHaveBeenCalledWith({ tipo: 'corte', caja: ulidDePrueba(3) }, 'ticket-58');
  });

  it('la reimpresión de una venta (y la carta sigue en carta)', async () => {
    const impresion = impresionFalsa();
    const venta = { id: ulidDePrueba(42), numero: 42, folio: 'V-1-42', fecha: '2026-07-01T10:00:00Z', cliente: { id: ulidDePrueba(1), nombre: 'Ana' },
      total: '150.00', estado: 'completada', es_venta_sombra: false, metodos_pago: [], detalles: [] } as unknown as Venta;
    await TestBed.configureTestingModule({
      imports: [VentaDetalleComponent],
      providers: [
        ...proveedoresDePantalla(), provideRouter([]),
        { provide: ImprimirDocumentoService, useValue: impresion },
        { provide: VentaService, useValue: { obtener: vi.fn().mockReturnValue(of(venta)) } },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: ulidDePrueba(42) }) } } },
      ],
    }).compileComponents();
    terminalCon('58mm');
    const fixture = TestBed.createComponent(VentaDetalleComponent);
    fixture.detectChanges();
    const raiz = fixture.nativeElement as HTMLElement;

    boton(raiz, 'Imprimir ticket')?.click();
    boton(raiz, 'Imprimir en carta')?.click();

    expect(impresion.imprimir.mock.calls).toEqual([
      [{ tipo: 'venta', venta: ulidDePrueba(42) }, 'ticket-58'],
      [{ tipo: 'venta', venta: ulidDePrueba(42) }, 'carta'],
    ]);
  });

  it('el comprobante de un abono de apartado', async () => {
    const impresion = impresionFalsa();
    const apartado = { id: ulidDePrueba(7), numero: 7, folio: 'A-1-7', fecha_creacion: '2026-07-01T10:00:00.000000Z',
      cliente: { id: ulidDePrueba(9), nombre: 'Maria Lopez' }, total: '600.00', total_abonado: '100.00', estado: 'activo',
      fecha_vencimiento: '2026-08-01', detalles: [],
      abonos: [{ id: ulidDePrueba(30), monto: '100.00', fecha: '2026-07-02T10:00:00Z', notas: null, pagos: [] }] } as unknown as Apartado;
    await TestBed.configureTestingModule({
      imports: [ApartadosRegistroComponent],
      providers: [
        ...proveedoresDePantalla(), provideAnimationsAsync(),
        { provide: BUSCADOR_CLIENTE, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: ImprimirDocumentoService, useValue: impresion },
        { provide: ApartadoService, useValue: { obtener: vi.fn().mockReturnValue(of({ apartado, permisos: { abonar: true, cancelar: true } })) } },
        { provide: MetodoPagoService, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: String(apartado.id) }) } } },
      ],
    }).compileComponents();
    terminalCon('58mm');
    const fixture = TestBed.createComponent(ApartadosRegistroComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('button[aria-label="Imprimir"]')?.click();

    expect(impresion.imprimir).toHaveBeenCalledWith({ tipo: 'abono', apartado: ulidDePrueba(7), abono: ulidDePrueba(30) }, 'ticket-58');
  });

  it('la remisión de un traspaso en ticket', async () => {
    const imprimir = vi.fn(() => of(undefined));
    const traspaso = { id: 'T1', folio: 'TR-1-7', estado: 'recibido', sucursal_origen_id: 7, sucursal_destino_id: 301,
      sucursal_origen_nombre: 'Norte', sucursal_destino_nombre: 'Sucursal principal', enviado_en: '2026-12-07T10:00:00Z',
      recibido_en: '2026-12-07T12:00:00Z', cancelado_en: null, enviado_por_nombre: 'Elena', recibido_por_nombre: 'Luis',
      cancelado_por_nombre: null, valor_faltante: '0.00', lineas: [] };
    TestBed.configureTestingModule({
      imports: [TraspasoRegistroComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'T1' }) } } },
        { provide: TraspasoService, useValue: { obtener: vi.fn(() => of(traspaso)), sucursales: vi.fn(() => of([])) } },
        { provide: ProductoService, useValue: { listar: vi.fn(() => of({ data: [], total: 0 })) } },
        { provide: BUSCADOR_PRODUCTO, useValue: {} },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn(() => of([])) } },
        { provide: ConfirmDialogService, useValue: { confirm: vi.fn() } },
        { provide: ToastService, useValue: { error: vi.fn(), success: vi.fn() } },
        { provide: ImprimirDocumentoService, useValue: { disponible: true, imprimiendo: () => false, imprimir } },
        { provide: REGISTRO_NAVEGACION, useValue: [{ clave: 'traspasos-inventario', ruta: 'inventario/traspasos', nombre: 'Traspasos', icono: 'pi pi-truck' }] },
      ],
    });
    terminalCon('58mm');
    const fixture = TestBed.createComponent(TraspasoRegistroComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    boton(fixture.nativeElement as HTMLElement, 'Imprimir ticket')?.click();

    expect(imprimir).toHaveBeenCalledWith({ tipo: 'traspaso', traspaso: 'T1' }, 'ticket-58');
  });
});
