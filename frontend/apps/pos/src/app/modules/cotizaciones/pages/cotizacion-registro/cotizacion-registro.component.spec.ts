import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { AuditLogSource, ConfirmDialogService, ToastService } from '@nianva/ui-shared';
import { aplicarErroresServidor } from '@nianva/ui-forms';
import { MetodoPagoService, VentaService } from '@nianva/domain-tpv';
import { Cotizacion, CotizacionService } from '@nianva/domain-cotizaciones';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { Observable, of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { AuthStateService } from '../../../../auth/auth-state.service';
import {
  BUSCADOR_CLIENTE,
  BUSCADOR_PRODUCTO,
  BUSCADOR_VARIANTE_DE_PRODUCTO,
} from '../../../../core/buscadores-entidad.tokens';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ulidDePrueba } from '../../../../testing/ulid-de-prueba';
import { CotizacionRegistroComponent } from './cotizacion-registro.component';

// jsdom no implementa ResizeObserver -- lo usa PrimeNG's TabList (detras de
// RecordTabsComponent) en ngAfterViewInit. Mismo stub que
// cliente-detalle.component.spec.ts.
// Correccion: RecordTabs ya usa Material, pero sigue necesitando el stub en jsdom.
vi.stubGlobal('ResizeObserver', class {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
});

const usuario = {
  id: 1,
  nombre: 'Ana',
  apellido: null,
  correo: 'ana@test.com',
  tenant_id: 3,
  sucursal_id: 7,
  es_superadmin: false,
  roles: ['vendedor'],
  requiere_dos_factor: false,
  dos_factor_confirmado: false,
};

function cotizacionCon(overrides: Partial<Cotizacion> = {}): Cotizacion {
  return {
    id: ulidDePrueba(5),
    numero_cotizacion: 'COT-000005',
    cliente: { id: ulidDePrueba(9), nombre: 'Juan Pérez' },
    total: '500.00',
    descuento: '0.00',
    estado: 'pendiente',
    validez_dias: 15,
    fecha_vencimiento: '2030-01-01',
    observaciones: null,
    uso_cfdi: null,
    venta_id: null,
    detalles: [],
    created_at: '2026-07-27T10:00:00Z',
    updated_at: '2026-07-27T10:00:00Z',
    ...overrides,
  };
}

describe('CotizacionRegistroComponent', () => {
  let fixture: ComponentFixture<CotizacionRegistroComponent>;
  let cotizacionService: {
    obtener: ReturnType<typeof vi.fn>;
    crear: ReturnType<typeof vi.fn>;
    actualizar: ReturnType<typeof vi.fn>;
    convertir: ReturnType<typeof vi.fn>;
    anular: ReturnType<typeof vi.fn>;
    permisos: () => Observable<{ precio_manual: boolean }>;
  };
  let confirmDialog: { confirm: ReturnType<typeof vi.fn> };
  let toast: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn>; warn: ReturnType<typeof vi.fn> };
  let router: Router;

  async function crear(id: string | null, cotizacion = cotizacionCon()): Promise<void> {
    cotizacionService = {
      obtener: vi.fn().mockReturnValue(of(cotizacion)),
      crear: vi.fn(),
      actualizar: vi.fn(),
      convertir: vi.fn(),
      anular: vi.fn(),
      permisos: () => of({ precio_manual: true }),
    };
    confirmDialog = { confirm: vi.fn().mockResolvedValue(true) };
    toast = { success: vi.fn(), error: vi.fn(), warn: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [CotizacionRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        ...proveedoresDePantalla(),
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: CotizacionService, useValue: cotizacionService },
        { provide: MetodoPagoService, useValue: { listar: vi.fn().mockReturnValue(of([{ id: 1, nombre: 'Efectivo', tipo: 'efectivo' }])) } },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ConfirmDialogService, useValue: confirmDialog },
        { provide: ToastService, useValue: toast },
        { provide: VentaService, useValue: { cotizar: vi.fn() } },
        { provide: AuthStateService, useValue: { usuario: () => usuario } },
        { provide: BUSCADOR_CLIENTE, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([])) } },
        {
          provide: REGISTRO_NAVEGACION,
          useValue: [{ clave: 'cotizaciones', ruta: 'cotizaciones', nombre: 'Cotizaciones', icono: 'pi pi-file-edit' }],
        },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap(id === null ? {} : { id }),
              queryParamMap: convertToParamMap({}),
            },
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CotizacionRegistroComponent);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  }

  it('sin :id en la ruta, arranca en modo crear (formulario vacío, no pide la cotización)', async () => {
    await crear(null);

    expect(fixture.componentInstance['nuevo']).toBe(true);
    expect(fixture.componentInstance['modo']()).toBe('edicion');
    expect(cotizacionService.obtener).not.toHaveBeenCalled();
  });

  it('con :id en la ruta, arranca en lectura y precarga los datos de la cotización', async () => {
    await crear(ulidDePrueba(5));

    expect(fixture.componentInstance['nuevo']).toBe(false);
    expect(fixture.componentInstance['modo']()).toBe('lectura');
    expect(cotizacionService.obtener).toHaveBeenCalledWith(ulidDePrueba(5));
    expect(fixture.componentInstance['clienteId']()).toBe(ulidDePrueba(9));
    expect(fixture.componentInstance['validezDias']()).toBe(15);
  });

  it('guardar() en modo crear manda sucursal_id del usuario autenticado, nunca un input del formulario', async () => {
    await crear(null);
    cotizacionService.crear.mockReturnValue(of({ ...cotizacionCon(), id: ulidDePrueba(10) }));

    fixture.componentInstance.onLineasCambio({
      items: [{ variante_id: 5, cantidad: 1, precio_unitario: 100, descuento: 0 }],
      subtotal: 100,
    });
    fixture.componentInstance['guardar']();

    expect(cotizacionService.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        sucursal_id: 7,
        items: [{ variante_id: 5, cantidad: 1, precio_unitario: 100, descuento: 0 }],
      }),
    );
    expect(router.navigate).toHaveBeenCalledWith(['/cotizaciones', ulidDePrueba(10)]);
  });

  it('guardar() en modo editar llama a actualizar() con el id de la ruta, no a crear()', async () => {
    await crear(ulidDePrueba(5));
    cotizacionService.actualizar.mockReturnValue(of(cotizacionCon()));

    fixture.componentInstance.onLineasCambio({
      items: [{ variante_id: 5, cantidad: 1, precio_unitario: 100, descuento: 0 }],
      subtotal: 100,
    });
    fixture.componentInstance['guardar']();

    expect(cotizacionService.actualizar).toHaveBeenCalledWith(
      ulidDePrueba(5),
      expect.objectContaining({ cliente_id: ulidDePrueba(9) }),
    );
    expect(cotizacionService.crear).not.toHaveBeenCalled();
  });

  it('sin lineas, guardar() no llama al backend', async () => {
    await crear(null);

    fixture.componentInstance['guardar']();

    expect(cotizacionService.crear).not.toHaveBeenCalled();
  });

  it('si el backend reporta sucursal_requerida, muestra el mensaje fijo', async () => {
    await crear(null);
    cotizacionService.crear.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 422,
        error: { message: 'La operacion requiere una sucursal.', error_code: 'sucursal_requerida' },
      })),
    );
    fixture.componentInstance.onLineasCambio({
      items: [{ variante_id: 5, cantidad: 1, precio_unitario: 100, descuento: 0 }],
      subtotal: 100,
    });
    fixture.componentInstance['guardar']();

    expect(toast.error).toHaveBeenCalledWith(
      'Tu usuario no tiene sucursal asignada; pide a un administrador que te asigne una.',
    );
  });

  it('pendiente, no vencida, con cliente: puedeConvertir() es verdadero', async () => {
    await crear(ulidDePrueba(5), cotizacionCon({ fecha_vencimiento: '2030-01-01' }));
    expect(fixture.componentInstance['puedeConvertir']()).toBe(true);
  });

  it('vencida (fecha_vencimiento en el pasado): puedeConvertir() es falso aunque este pendiente', async () => {
    await crear(ulidDePrueba(5), cotizacionCon({ fecha_vencimiento: '2020-01-01' }));
    expect(fixture.componentInstance['puedeConvertir']()).toBe(false);
  });

  it('sin cliente: puedeConvertir() es falso (CotizacionService.convertirAVenta exige cliente)', async () => {
    await crear(ulidDePrueba(5), cotizacionCon({ fecha_vencimiento: '2030-01-01', cliente: null }));
    expect(fixture.componentInstance['puedeConvertir']()).toBe(false);
  });

  it('ya convertida: puedeConvertir(), puedeEditar() y puedeAnular() son todos falsos', async () => {
    await crear(ulidDePrueba(5), cotizacionCon({ estado: 'convertida', venta_id: ulidDePrueba(88) }));

    expect(fixture.componentInstance['puedeConvertir']()).toBe(false);
    expect(fixture.componentInstance['puedeEditar']()).toBe(false);
    expect(fixture.componentInstance['puedeAnular']()).toBe(false);
  });

  it('confirmarConvertir() llama a convertir() y navega a la venta creada', async () => {
    await crear(ulidDePrueba(5));
    cotizacionService.convertir.mockReturnValue(of({ ventaId: 42 }));

    fixture.componentInstance['abrirConvertir']();
    fixture.componentInstance['metodoPagoElegido'].set(1);
    fixture.componentInstance['confirmarConvertir']();

    expect(cotizacionService.convertir).toHaveBeenCalledWith(ulidDePrueba(5), 1, expect.any(String));
    expect(router.navigate).toHaveBeenCalledWith(['/tpv/ventas', 42]);
  });

  it('confirmarConvertir() con error de negocio (ej. cotizacion_vencida) muestra el mensaje real', async () => {
    await crear(ulidDePrueba(5));
    cotizacionService.convertir.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 422, error: { message: 'La cotización ya venció.', error_code: 'cotizacion_vencida' } })),
    );
    fixture.componentInstance['abrirConvertir']();
    fixture.componentInstance['metodoPagoElegido'].set(1);
    fixture.componentInstance['confirmarConvertir']();

    expect(toast.error).toHaveBeenCalledWith('La cotización ya venció.');
  });

  it('anular() pide confirmación antes de llamar al backend', async () => {
    await crear(ulidDePrueba(5));
    confirmDialog.confirm.mockResolvedValue(false);

    await fixture.componentInstance['anular']();

    expect(cotizacionService.anular).not.toHaveBeenCalled();
  });

  it('anular() confirmado llama al backend y recarga la cotización', async () => {
    await crear(ulidDePrueba(5));
    cotizacionService.anular.mockReturnValue(of(undefined));

    await fixture.componentInstance['anular']();

    expect(cotizacionService.anular).toHaveBeenCalledWith(ulidDePrueba(5));
    expect(toast.success).toHaveBeenCalledWith('Cotización anulada.');
    expect(cotizacionService.obtener).toHaveBeenCalledTimes(2);
  });


  it('asigna el error anidado del backend solo al control de su línea y lo conserva al quitar otra', async () => {
    await crear(null);
    fixture.componentInstance.onLineasCambio({
      items: [
        { variante_id: 5, cantidad: 2, precio_unitario: 20, descuento: 3 },
        { variante_id: 6, cantidad: 3, precio_unitario: 25, descuento: 2 },
      ],
      subtotal: 110,
    });
    const formulario = fixture.componentInstance.formularioLineas;

    expect(
      aplicarErroresServidor(formulario, {
        error: { errors: { 'items.1.cantidad': ['Cantidad rechazada'] } },
      }),
    ).toBe(true);
    expect(formulario.controls.items.at(1).controls.cantidad.getError('servidor')).toBe('Cantidad rechazada');
    expect(formulario.controls.items.at(0).controls.cantidad.hasError('servidor')).toBe(false);

    fixture.componentInstance['quitarLinea']({ indice: 0 });
    fixture.componentInstance.onLineasCambio({
      items: [{ variante_id: 6, cantidad: 3, precio_unitario: 25, descuento: 2 }],
      subtotal: 73,
    });
    aplicarErroresServidor(formulario, {
      error: { errors: { 'items.0.precio_unitario': ['Precio rechazado'] } },
    });
    expect(formulario.controls.items.at(0).controls.precio_unitario.getError('servidor')).toBe('Precio rechazado');
  });
  it('suma los importes redondeados por línea con centavos enteros', async () => {
    await crear(null);
    fixture.componentInstance['lineas'].set([
      { variante_id: 1, etiqueta: 'Uno', cantidad: 1.5, precio_unitario: 0.01, descuento: 0 },
      { variante_id: 2, etiqueta: 'Dos', cantidad: 1.5, precio_unitario: 0.01, descuento: 0 },
    ]);

    expect(fixture.componentInstance['subtotal']()).toBe(0.04);
  });

  it('redondea después del descuento cuando una línea queda en medio centavo negativo', async () => {
    await crear(null);
    fixture.componentInstance['lineas'].set([
      { variante_id: 1, etiqueta: 'Uno', cantidad: 1.5, precio_unitario: 0.01, descuento: 0.02 },
      { variante_id: 2, etiqueta: 'Dos', cantidad: 1, precio_unitario: 0.02, descuento: 0 },
    ]);

    expect(fixture.componentInstance['subtotal']()).toBe(0.01);
  });

  it('guardar sin precio_manual envía los importes de las líneas aunque estén deshabilitados', async () => {
    await crear(null);
    cotizacionService.crear.mockReturnValue(of({ ...cotizacionCon(), id: ulidDePrueba(99) }));
    fixture.componentInstance['precioManual'].set(false);
    fixture.componentInstance['lineas'].set([
      { variante_id: 5, etiqueta: 'Uno', cantidad: 2, precio_unitario: 20, descuento: 3 },
      { variante_id: 6, etiqueta: 'Dos', cantidad: 3, precio_unitario: 25, descuento: 2 },
    ]);
    fixture.componentInstance['guardar']();

    expect(cotizacionService.crear).toHaveBeenCalledWith(
      expect.objectContaining({
        sucursal_id: 7,
        items: [
          { variante_id: 5, cantidad: 2, precio_unitario: 20, descuento: 3 },
          { variante_id: 6, cantidad: 3, precio_unitario: 25, descuento: 2 },
        ],
      }),
    );
  });
});
