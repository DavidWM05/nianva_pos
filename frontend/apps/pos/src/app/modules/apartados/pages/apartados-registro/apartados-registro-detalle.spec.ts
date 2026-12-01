import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { BUSCADOR_CLIENTE } from '../../../../core/buscadores-entidad.tokens';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { AuditLogSource, ToastService } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { By } from '@angular/platform-browser';
import { describe, expect, it, vi } from 'vitest';
import { ulidDePrueba } from '../../../../testing/ulid-de-prueba';

// jsdom (el entorno de estos tests) no implementa ResizeObserver -- lo usa
// PrimeNG's TabList (detras de RecordTabsComponent) en ngAfterViewInit.
// Mismo stub que cliente-detalle.component.spec.ts.
/* eslint-disable @typescript-eslint/no-empty-function */
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver;
}
/* eslint-enable @typescript-eslint/no-empty-function */

import { LineasPagoComponent } from '../../../tpv/lineas-pago/lineas-pago.component';
import { MetodoPagoService } from '@nianva/domain-tpv';
import { Apartado, ApartadoDetallePermisos, ApartadoService } from '@nianva/domain-apartados';
import { ApartadosRegistroComponent } from './apartados-registro.component';

describe('ApartadosRegistroComponent', () => {
  let fixture: ComponentFixture<ApartadosRegistroComponent>;
  let apartadoService: {
    obtener: ReturnType<typeof vi.fn>;
    registrarAbono: ReturnType<typeof vi.fn>;
    liquidar: ReturnType<typeof vi.fn>;
    cancelar: ReturnType<typeof vi.fn>;
  };

  function apartadoBase(overrides: Partial<Apartado> = {}): Apartado {
    return {
      id: ulidDePrueba(7),
      folio: 'A-1-7',
      fecha_creacion: '2026-07-01T10:00:00.000000Z',
      cliente: { id: ulidDePrueba(9), nombre: 'Maria Lopez' },
      total: '600.00',
      total_abonado: '480.00',
      estado: 'activo',
      fecha_vencimiento: '2026-08-01',
      fecha_completado: null,
      fecha_cancelado: null,
      motivo_cancelacion: null,
      venta_id: null,
      notas: null,
      detalles: [],
      abonos: [],
      ...overrides,
    };
  }

  async function crearComponente(
    apartado: Apartado,
    permisos: ApartadoDetallePermisos = { abonar: true, cancelar: true },
  ): Promise<void> {
    apartadoService = {
      obtener: vi.fn().mockReturnValue(of({ apartado, permisos })),
      registrarAbono: vi.fn(),
      liquidar: vi.fn(),
      cancelar: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ApartadosRegistroComponent],
      providers: [
        ...proveedoresDePantalla(),
        { provide: BUSCADOR_CLIENTE, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        provideAnimationsAsync(),
        { provide: ApartadoService, useValue: apartadoService },
        { provide: MetodoPagoService, useValue: { listar: vi.fn().mockReturnValue(of([{ id: 1, nombre: 'Efectivo', tipo: 'efectivo' }])) } },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: String(apartado.id) }) } } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ApartadosRegistroComponent);
    fixture.detectChanges();
  }

  it('liquidar esta deshabilitado si el saldo no esta cubierto', async () => {
    await crearComponente(apartadoBase({ total: '600.00', total_abonado: '480.00' }));

    expect(fixture.componentInstance['puedeLiquidar']()).toBe(false);
    expect(fixture.componentInstance['saldoPendiente']()).toBe(120);
  });

  it('liquidar esta habilitado cuando el saldo ya esta cubierto', async () => {
    await crearComponente(apartadoBase({ total: '600.00', total_abonado: '600.00' }));

    expect(fixture.componentInstance['puedeLiquidar']()).toBe(true);

    apartadoService.liquidar.mockReturnValue(of(apartadoBase({ estado: 'completado', total_abonado: '600.00' })));
    fixture.componentInstance.liquidar();

    expect(apartadoService.liquidar).toHaveBeenCalledWith(ulidDePrueba(7), expect.any(String));
  });

  it('registra un abono con pago mixto que cuadra con el monto capturado', async () => {
    await crearComponente(apartadoBase());
    apartadoService.registrarAbono.mockReturnValue(of(apartadoBase({ total_abonado: '600.00' })));

    fixture.componentInstance['montoAbono'].set(120);
    fixture.detectChanges();

    const lineasPago: LineasPagoComponent = fixture.debugElement.query(By.directive(LineasPagoComponent)).componentInstance;
    lineasPago.actualizarMetodoPago(0, 1);
    lineasPago.actualizarMontoPago(0, 120);
    fixture.detectChanges();

    expect(fixture.componentInstance['pagoAbonoCuadra']()).toBe(true);

    fixture.componentInstance.registrarAbono();

    expect(apartadoService.registrarAbono).toHaveBeenCalledWith(ulidDePrueba(7), {
      monto: 120,
      pagos: [{ metodo_pago_id: 1, monto: 120 }],
    }, expect.any(String));
  });

  it('cancelar muestra los abonos pendientes que devuelve el backend', async () => {
    await crearComponente(apartadoBase());
    apartadoService.cancelar.mockReturnValue(
      of({
        apartado: apartadoBase({ estado: 'cancelado', motivo_cancelacion: 'Cliente se arrepintio' }),
        tieneAbonosPendientes: true,
        montoAbonadoPendiente: 480,
      }),
    );

    fixture.componentInstance.abrirCancelacion();
    fixture.componentInstance['motivoCancelacion'].set('Cliente se arrepintio');
    fixture.componentInstance.confirmarCancelacion();
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('480');
    expect(fixture.componentInstance['resultadoCancelacion']()?.tieneAbonosPendientes).toBe(true);
  });

  it('oculta "Cancelar apartado" sin el permiso apartados.cancelar', async () => {
    await crearComponente(apartadoBase(), { abonar: true, cancelar: false });

    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Cancelar apartado');
  });
});
