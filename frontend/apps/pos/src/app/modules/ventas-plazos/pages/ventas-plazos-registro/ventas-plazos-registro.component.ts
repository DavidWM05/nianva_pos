import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import {
  CambioListado,
  ColumnaListado,
  MetaListado,
  TablaComponent,
} from '@nianva/ui-data';
import { SkeletonComponent } from '@nianva/ui-feedback';
import {
  BtnEnviarComponent,
  CampoComponent,
  InputDineroComponent,
  SelectFiltroComponent,
} from '@nianva/ui-forms';
import {
  aCentavos,
  CantidadPipe,
  DineroPipe,
  FechaPipe,
  PorcentajePipe,
} from '@nianva/ui-format';
import {
  DatosComponent,
  FormActionsComponent,
  RegistroCabeceraComponent,
  SectionComponent,
} from '@nianva/ui-layout';
import { ModalComponent } from '@nianva/ui-overlays';
import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';
import {
  AuditLogViewerComponent,
  EntidadSelectorComponent,
  RecordTabConfig,
  RecordTabsComponent,
  ToastService,
  esErrorNegocio,
  leerErrorNegocio,
  mensajeError,
} from '@nianva/ui-shared';
import {
  Periodicidad,
  PlanPago,
  PlanPagoCuota,
  PlanPagoService,
} from '@nianva/domain-ventas-plazos';

import { BUSCADOR_VENTA } from '../../../../core/buscadores-entidad.tokens';
import { IntentoOperacion } from '../../../../core/operaciones/intento-operacion';

const PERIODICIDADES: { label: string; value: Periodicidad }[] = [
  { label: 'Mensual', value: 'mensual' },
  { label: 'Quincenal', value: 'quincenal' },
  { label: 'Semanal', value: 'semanal' },
];

/** Solo alta -- PlanPagoController no tiene update()/destroy(). */
/**
 * Vista de registro (RecordTabsComponent, obligatorio -- CLAUDE.md §4).
 * Sin permisos de gating: mismo criterio que Préstamos/Gift Cards -- se
 * muestran las acciones siempre y el 403 real (si aplica) se ve como toast.
 */
/**
 * Registro de ventas a plazos (UI-20): /nuevo crea y /:id abre en lectura.
 * El plan creado no se edita; las cuotas y su estado viven en el cuerpo y
 * pagar una cuota conserva su modal e idempotencia. La unica pestaña es
 * Auditoria.
 */
@Component({
  selector: 'nucleo-ventas-plazos-registro',
  standalone: true,
  imports: [
    AuditLogViewerComponent,
    BtnEnviarComponent,
    CampoComponent,
    CantidadPipe,
    DatosComponent,
    DineroPipe,
    EntidadSelectorComponent,
    FechaPipe,
    FormActionsComponent,
    FormsModule,
    InputDineroComponent,
    ModalComponent,
    PorcentajePipe,
    RecordTabsComponent,
    RegistroCabeceraComponent,
    RegistroComponent,
    SectionComponent,
    SelectFiltroComponent,
    SkeletonComponent,
    TablaComponent,
  ],
  templateUrl: './ventas-plazos-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VentasPlazosRegistroComponent implements OnInit {
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly planPagoService = inject(PlanPagoService);
  private readonly toast = inject(ToastService);
  // API-07: una llave por operacion; se conserva si el envio falla y se renueva al confirmar.
  private readonly intentoPlan = new IntentoOperacion();
  // API-07: una llave por operacion; se conserva si el envio falla y se renueva al confirmar.
  private readonly intentoCuota = new IntentoOperacion();

  protected readonly buscadorVenta = inject(BUSCADOR_VENTA);
  protected readonly periodicidades = PERIODICIDADES;

  protected readonly id = this.ruta.snapshot.paramMap.get('id');
  protected readonly nuevo = this.id === null;
  protected readonly modo = signal<ModoRegistro>(this.nuevo ? 'edicion' : 'lectura');
  protected readonly estado = signal<'cargando' | 'error' | 'listo'>(this.nuevo ? 'listo' : 'cargando');
  protected readonly tabs: RecordTabConfig[] = [{ label: 'Auditoría', icon: 'pi pi-history' }];

  // DAT-08: ulid de la venta elegida.
  protected readonly ventaId = signal<string | null>(null);
  protected readonly numeroCuotas = signal<number | null>(6);
  protected readonly tasaInteres = signal<number | null>(null);
  protected readonly periodicidad = signal<Periodicidad>('mensual');
  protected readonly fechaInicio = signal('');
  protected readonly guardando = signal(false);

  protected readonly plan = signal<PlanPago | null>(null);
  protected readonly titulo = computed(() => {
    if (this.nuevo) return 'Nuevo plan de pago';
    return this.plan()?.folio ?? 'Plan de pago sin folio';
  });

  // -- Pagar cuota --
  protected readonly cuotaAPagar = signal<PlanPagoCuota | null>(null);
  protected readonly montoPago = signal<number | null>(null);
  protected readonly pagando = signal(false);

  ngOnInit(): void {
    // DAT-08: el parámetro de la ruta es el ulid; nunca Number().
    if (this.id !== null) {
      this.cargar(this.id);
    }
  }

  crear(): void {
    const ventaId = this.ventaId();
    const numeroCuotas = this.numeroCuotas();
    if (ventaId === null || !numeroCuotas || numeroCuotas < 2) {
      this.toast.warn(
        'Selecciona una venta y un número de cuotas válido (mínimo 2).',
      );

      return;
    }

    this.guardando.set(true);

    const plan = {
      numero_cuotas: numeroCuotas,
      tasa_interes: this.tasaInteres() ?? undefined,
      periodicidad: this.periodicidad(),
      fecha_inicio: this.fechaInicio() || null,
    };

    this.intentoPlan
      .ejecutar({ venta: ventaId, ...plan }, (llave) => this.planPagoService.crearPlan(ventaId, plan, llave))
      .subscribe({
        next: (plan) => {
          this.guardando.set(false);
          this.toast.success('Plan de pago a plazos creado.');
          this.router.navigate(['/ventas-plazos', plan.id]);
        },
        error: (error: HttpErrorResponse) => {
          this.guardando.set(false);
          this.toast.error(
            mensajeError(error, 'No se pudo crear el plan de pago.'),
          );

          if (esErrorNegocio(error, 'plan_pago_ya_activo')) {
            const planPagoId =
              leerErrorNegocio(error)?.contexto['plan_pago_id'];

            if (typeof planPagoId === 'number') {
              this.router.navigate(['/ventas-plazos', planPagoId]);
            }
          }
        },
      });
  }

  abrirPagarCuota(cuota: PlanPagoCuota): void {
    this.cuotaAPagar.set(cuota);
    this.montoPago.set(aCentavos(cuota.monto) / 100);
  }

  protected cerrarPagarCuota(): void {
    this.cuotaAPagar.set(null);
  }

  confirmarPagarCuota(): void {
    const plan = this.plan();
    const cuota = this.cuotaAPagar();
    const monto = this.montoPago();
    if (!plan || !cuota || !monto || monto <= 0) return;

    this.pagando.set(true);

    const pago = { cuota_id: cuota.id, monto };
    this.intentoCuota
      .ejecutar({ plan: plan.id, ...pago }, (llave) => this.planPagoService.pagarCuota(plan.id, pago, llave))
      .subscribe({
        next: () => {
          this.pagando.set(false);
          this.cuotaAPagar.set(null);
          this.toast.success('Cuota pagada.');
          this.cargar(plan.id);
        },
        error: (error: HttpErrorResponse) => {
          this.pagando.set(false);
          this.toast.error(
            mensajeError(error, 'No se pudo registrar el pago de la cuota.'),
          );

          if (esErrorNegocio(error, 'cuota_ya_pagada')) {
            this.cargar(plan.id);
          }
        },
      });
  }

  protected cancelar(): void {
    if (this.id !== null) {
      this.modo.set('lectura');
      return;
    }

    void this.router.navigate(['/ventas-plazos']);
  }

  protected cargar(id: string): void {
    this.estado.set('cargando');
    this.planPagoService.obtener(id).subscribe({
      next: (plan) => {
        this.plan.set(plan);
        this.estado.set('listo');
      },
      error: () => {
        this.estado.set('error');
      },
    });
  }

  protected reintentar(): void {
    this.cargar(this.id ?? '');
  }

  protected readonly paginaHistorial = signal(1);
  protected readonly filasPorPagina = signal(25);
  protected readonly historial = computed(() => this.plan()?.cuotas ?? []);
  protected readonly filasHistorial = computed(() =>
    this.historial().slice(
      (this.paginaHistorial() - 1) * this.filasPorPagina(),
      this.paginaHistorial() * this.filasPorPagina(),
    ),
  );
  protected readonly metaHistorial = computed<MetaListado>(() => ({
    total: this.historial().length,
    page: this.paginaHistorial(),
    rows: this.filasPorPagina(),
    filtros_aplicados: {},
    permisos: {},
  }));
  protected readonly columnasHistorial: ColumnaListado<
    NonNullable<PlanPago['cuotas']>[number]
  >[] = [
    { tipo: 'cantidad', campo: 'numero_cuota', encabezado: '#' },
    { tipo: 'dinero', campo: 'monto', encabezado: 'Monto' },
    { tipo: 'dinero', campo: 'monto_capital', encabezado: 'Capital' },
    { tipo: 'dinero', campo: 'monto_interes', encabezado: 'Interés' },
    { tipo: 'fecha', campo: 'fecha_vencimiento', encabezado: 'Vence' },
    { tipo: 'estado', campo: 'estado', encabezado: 'Estado', entidad: 'cuota' },
    {
      tipo: 'acciones',
      acciones: (fila) =>
        fila.estado !== 'pagada'
          ? [
              {
                tipo: 'custom',
                id: 'pagar',
                descripcion: 'Pagar',
                icono: 'pi pi-dollar',
              },
            ]
          : [],
    },
  ];

  protected cambiarPaginaHistorial(evento: CambioListado): void {
    this.paginaHistorial.set(evento.page);
    this.filasPorPagina.set(evento.rows);
  }
}
