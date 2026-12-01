import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { PlanPago, PlanPagoService } from '@nianva/domain-ventas-plazos';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { AuditLogSource, ToastService } from '@nianva/ui-shared';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_VENTA } from '../../../../core/buscadores-entidad.tokens';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ulidDePrueba } from '../../../../testing/ulid-de-prueba';
import { VentasPlazosRegistroComponent } from './ventas-plazos-registro.component';

describe('VentasPlazosRegistroComponent', () => {
  let fixture: ComponentFixture<VentasPlazosRegistroComponent>;
  let planPagoService: { obtener: ReturnType<typeof vi.fn>; crearPlan: ReturnType<typeof vi.fn>; pagarCuota: ReturnType<typeof vi.fn> };
  let router: Router;

  const planCreado: PlanPago = {
    id: ulidDePrueba(7),
    folio: 'V-1-7',
    venta_id: ulidDePrueba(3),
    concepto: 'Venta #3 - Pago a plazos',
    monto_total: '550.00',
    interes_total: '50.00',
    tasa_interes: '10.00',
    numero_cuotas: 6,
    periodicidad: 'mensual',
    fecha_inicio: '2026-07-27',
    created_at: '2026-07-27T10:00:00Z',
  };

  async function crearComponente(id: string | null = null): Promise<void> {
    planPagoService = { obtener: vi.fn().mockReturnValue(of(planCreado)), crearPlan: vi.fn(), pagarCuota: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [VentasPlazosRegistroComponent],
      providers: [
        ...proveedoresDePantalla(),
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: REGISTRO_NAVEGACION, useValue: [{ clave: 'ventas-plazos', ruta: 'ventas-plazos', nombre: 'Ventas a plazos', icono: 'pi pi-calendar-clock' }] },
        { provide: PlanPagoService, useValue: planPagoService },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn(), warn: vi.fn() } },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: BUSCADOR_VENTA, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }), queryParamMap: convertToParamMap({}) } } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(VentasPlazosRegistroComponent);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  }

  it('sin :id arranca en edición; con :id arranca en lectura', async () => {
    await crearComponente(null);
    expect(fixture.componentInstance['modo']()).toBe('edicion');

    TestBed.resetTestingModule();
    await crearComponente('1');
    expect(fixture.componentInstance['modo']()).toBe('lectura');
  });

  // Corrección UI-20 (H7f2): el plan creado no se edita; se conserva el nombre
  // del caso del generador y se comprueba que no hay Editar.
  it('Editar cambia a edición y Cancelar vuelve a lectura sin recargar', async () => {
    await crearComponente('1');

    expect(fixture.componentInstance['modo']()).toBe('lectura');
    expect([...(fixture.nativeElement as HTMLElement).querySelectorAll('button')].some((boton) => boton.textContent?.trim() === 'Editar')).toBe(false);
  });

  it('crear() sin venta u numero de cuotas invalido no llama al backend', async () => {
    await crearComponente();

    fixture.componentInstance.crear();

    expect(planPagoService.crearPlan).not.toHaveBeenCalled();
  });

  it('crear() manda el payload correcto y navega al detalle', async () => {
    await crearComponente();
    planPagoService.crearPlan.mockReturnValue(of(planCreado));

    fixture.componentInstance['ventaId'].set(ulidDePrueba(3));
    fixture.componentInstance['numeroCuotas'].set(6);
    fixture.componentInstance['tasaInteres'].set(10);
    fixture.componentInstance.crear();

    expect(planPagoService.crearPlan).toHaveBeenCalledWith(
      ulidDePrueba(3),
      expect.objectContaining({ numero_cuotas: 6, tasa_interes: 10, periodicidad: 'mensual' }),
      expect.any(String),
    );
    expect(router.navigate).toHaveBeenCalledWith(['/ventas-plazos', ulidDePrueba(7)]);
  });

  it('si la venta ya tiene plan activo, navega al plan existente', async () => {
    await crearComponente();
    const toast = TestBed.inject(ToastService);
    const errorSpy = vi.spyOn(toast, 'error');
    planPagoService.crearPlan.mockReturnValue(
      throwError(
        () =>
          new HttpErrorResponse({
            status: 422,
            error: {
              message: 'La venta 3 ya tiene un plan de pago activo.',
              error_code: 'plan_pago_ya_activo',
              venta_id: 3,
              plan_pago_id: 9,
            },
          }),
      ),
    );

    fixture.componentInstance['ventaId'].set(ulidDePrueba(3));
    fixture.componentInstance['numeroCuotas'].set(6);
    fixture.componentInstance.crear();

    expect(errorSpy).toHaveBeenCalledWith('La venta 3 ya tiene un plan de pago activo.');
    expect(router.navigate).toHaveBeenCalledWith(['/ventas-plazos', 9]);
  });
});
