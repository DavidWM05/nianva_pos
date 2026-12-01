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
import { MatButton } from '@angular/material/button';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { ActivatedRoute, Router } from '@angular/router';
import { limitesDe } from '@nianva/api-contrato';
import { ColumnaListado, MetaListado, TablaComponent } from '@nianva/ui-data';
import { AlertComponent, SkeletonComponent, ToastService } from '@nianva/ui-feedback';
import {
  BtnEnviarComponent,
  CampoComponent,
  InputDineroComponent,
} from '@nianva/ui-forms';
import {
  compararDinero,
  DineroPipe,
  FechaHoraPipe,
  FechaPipe,
  sumarDinero,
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
  ConfirmDialogService,
  EntidadSelectorComponent,
  RecordTabConfig,
  RecordTabsComponent,
  esErrorNegocio,
  mensajeError,
} from '@nianva/ui-shared';
import { GiftCard, GiftCardService, PagoRecarga } from '@nianva/domain-gift-cards';

import { BUSCADOR_CLIENTE } from '../../../../core/buscadores-entidad.tokens';
import { IntentoOperacion } from '../../../../core/operaciones/intento-operacion';
import {
  LineasPagoCambio,
  LineasPagoComponent,
} from '../../../tpv/lineas-pago/lineas-pago.component';

/**
 * Solo "emitir" (POST /api/gift-cards) -- GiftCardController no tiene
 * update(), asi que no hay modo editar para esta pantalla.
 */
/**
 * Vista de registro (RecordTabsComponent, obligatorio -- CLAUDE.md §4).
 */
/**
 * Registro de gift cards (UI-20): /nuevo emite y /:id abre en lectura.
 * Una gift card emitida no se edita; recargar y cancelar viven en
 * acciones-extra y el modal de recarga se conserva por ser un sub-recurso.
 *
 * General (cliente, saldos, vencimiento y recargas) va en el cuerpo; la
 * unica pestaña es Auditoria.
 */
@Component({
  selector: 'nucleo-gift-cards-registro',
  standalone: true,
  imports: [
    AlertComponent,
    AuditLogViewerComponent,
    BtnEnviarComponent,
    CampoComponent,
    DatosComponent,
    DineroPipe,
    EntidadSelectorComponent,
    FechaHoraPipe,
    FormActionsComponent,
    FechaPipe,
    FormsModule,
    InputDineroComponent,
    LineasPagoComponent,
    MatButton,
    MatDatepickerModule,
    ModalComponent,
    RecordTabsComponent,
    RegistroCabeceraComponent,
    RegistroComponent,
    SectionComponent,
    SkeletonComponent,
    TablaComponent,
  ],
  providers: [provideNativeDateAdapter()],
  templateUrl: './gift-cards-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GiftCardsRegistroComponent implements OnInit {
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly giftCardService = inject(GiftCardService);
  private readonly confirmDialog = inject(ConfirmDialogService);
  private readonly toast = inject(ToastService);
  // API-07: una llave por operacion; se conserva si el envio falla y se renueva al confirmar.
  private readonly intentoEmision = new IntentoOperacion();
  // API-07: una llave por operacion; se conserva si el envio falla y se renueva al confirmar.
  private readonly intentoRecarga = new IntentoOperacion();
  private readonly intentoCancelacion = new IntentoOperacion();

  protected readonly buscadorCliente = inject(BUSCADOR_CLIENTE);

  protected readonly id = this.ruta.snapshot.paramMap.get('id');
  protected readonly nuevo = this.id === null;
  protected readonly modo = signal<ModoRegistro>(this.nuevo ? 'edicion' : 'lectura');
  protected readonly estado = signal<'cargando' | 'error' | 'listo'>(this.nuevo ? 'listo' : 'cargando');
  protected readonly tabs: RecordTabConfig[] = [{ label: 'Auditoría', icon: 'pi pi-history' }];

  protected readonly clienteId = signal<string | null>(null);
  protected readonly monto = signal<number | null>(null);
  protected readonly fechaExpiracion = signal<Date | null>(null);
  protected readonly guardando = signal(false);

  protected readonly giftCard = signal<GiftCard | null>(null);
  protected readonly titulo = computed(() => {
    if (this.nuevo) return 'Nueva gift card';
    return this.giftCard()?.codigo ?? 'Gift card';
  });

  protected readonly puedeRecargar = computed(() => {
    const gc = this.giftCard();
    if (!gc) return false;

    return gc.estado !== 'cancelada' && !this.estaExpirada(gc);
  });

  protected readonly puedeCancelar = computed(
    () => this.giftCard()?.estado !== 'cancelada',
  );

  // -- Recargar --
  protected readonly mostrarRecargar = signal(false);
  protected readonly montoRecarga = signal<number | null>(null);
  protected readonly recargando = signal(false);
  protected readonly limitesRecarga = limitesDe('/gift-cards/{giftCard}/recargar', 'post');
  protected readonly pagosRecarga = signal<PagoRecarga[]>([]);
  protected readonly cajaRequerida = signal(false);
  protected readonly recargaValida = computed(() => {
    const monto = this.montoRecarga();
    const limites = this.limitesRecarga.monto;
    return monto !== null && Number.isFinite(monto) && monto >= limites.minimum && monto <= limites.maximum
      && this.pagosRecarga().length > 0 && this.pagosRecarga().every(pago => pago.monto > 0)
      && compararDinero(sumarDinero(...this.pagosRecarga().map(pago => pago.monto)), monto) === 0;
  });

  protected readonly paginaHistorial = signal(1);
  protected readonly filasPorPagina = signal(25);
  protected readonly historial = computed(() =>
    (this.giftCard()?.recargas ?? []).map((fila) => ({
      ...fila,
      usuarioTexto: fila.usuario?.nombre ?? '—',
    })),
  );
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
    NonNullable<GiftCard['recargas']>[number] & { usuarioTexto: string }
  >[] = [
    { tipo: 'fechaHora', campo: 'fecha', encabezado: 'Fecha' },
    { tipo: 'dinero', campo: 'monto', encabezado: 'Monto' },
    { tipo: 'texto', campo: 'usuarioTexto', encabezado: 'Registrada por' },
  ];

  ngOnInit(): void {
    // DAT-08: el parámetro de la ruta es el ulid; nunca Number().
    if (this.id !== null) {
      this.cargar(this.id);
    }
  }

  emitir(): void {
    const monto = this.monto();
    if (!monto || monto <= 0) return;

    const fechaExpiracion = this.fechaExpiracion();

    this.guardando.set(true);

    const emision = {
      cliente_id: this.clienteId(),
      monto,
      fecha_expiracion: fechaExpiracion
        ? fechaExpiracion.toISOString().slice(0, 10)
        : null,
    };

    this.intentoEmision
      .ejecutar(emision, (llave) => this.giftCardService.emitir(emision, llave))
      .subscribe({
        next: (giftCard) => {
          this.guardando.set(false);
          this.toast.success(`Gift card ${giftCard.codigo} emitida.`);
          this.router.navigate(['/gift-cards', giftCard.id]);
        },
        error: (error: HttpErrorResponse) => {
          this.guardando.set(false);
          this.toast.error(mensajeError(error, 'No se pudo emitir la gift card.'));
        },
      });
  }

  onPagosRecarga(evento: LineasPagoCambio): void {
    this.pagosRecarga.set(evento.pagos);
  }

  abrirRecargar(): void {
    this.montoRecarga.set(null);
    this.pagosRecarga.set([]);
    this.cajaRequerida.set(false);
    this.mostrarRecargar.set(true);
  }

  protected cerrarRecargar(): void {
    this.mostrarRecargar.set(false);
  }

  confirmarRecargar(): void {
    const giftCard = this.giftCard();
    const monto = this.montoRecarga();
    if (!giftCard || monto === null || !this.recargaValida()) return;

    this.recargando.set(true);

    // GiftCardController::recargar() devuelve el modelo via ->fresh(), sin
    // eager-load de `recargas` -- usar esa respuesta directamente borraria
    // el historial ya cargado. Se recarga con obtener() (mismo patron que
    // anular() y CuentaCobrarDetalleComponent) para traer `recargas` completo.
    const pagos = this.pagosRecarga();
    this.intentoRecarga.ejecutar({ gift_card: giftCard.id, monto, pagos }, (llave) => this.giftCardService.recargar(giftCard.id, monto, pagos, llave)).subscribe({
      next: () => {
        this.recargando.set(false);
        this.mostrarRecargar.set(false);
        this.cargar(giftCard.id);
        this.toast.success('Gift card recargada.');
      },
      error: (error: HttpErrorResponse) => {
        this.recargando.set(false);
        if (esErrorNegocio(error, 'caja_no_abierta')) {
          this.cajaRequerida.set(true);
          return;
        }
        this.toast.error(
          mensajeError(error, 'No se pudo recargar la gift card.'),
        );
      },
    });
  }

  async cancelar(): Promise<void> {
    if (this.id === null) {
      void this.router.navigate(['/gift-cards']);
      return;
    }

    const giftCard = this.giftCard();
    if (!giftCard) return;

    const confirmado = await this.confirmDialog.confirm({
      message: `¿Cancelar la gift card ${giftCard.codigo}? Esta acción no se puede deshacer.`,
      header: 'Cancelar gift card',
      severity: 'danger',
    });

    if (!confirmado) return;

    this.intentoCancelacion.ejecutar({ gift_card: giftCard.id }, (llave) => this.giftCardService.cancelar(giftCard.id, llave)).subscribe({
      next: () => {
        this.toast.success('Gift card cancelada.');
        this.cargar(giftCard.id);
      },
      error: (error: HttpErrorResponse) => {
        this.toast.error(
          mensajeError(error, 'No se pudo cancelar la gift card.'),
        );
      },
    });
  }

  protected cargar(id: string): void {
    this.estado.set('cargando');
    this.giftCardService.obtener(id).subscribe({
      next: (giftCard) => {
        this.giftCard.set(giftCard);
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

  protected cambiarPaginaHistorial(evento: { page: number; rows: number }): void {
    this.paginaHistorial.set(evento.page);
    this.filasPorPagina.set(evento.rows);
  }

  private estaExpirada(gc: GiftCard): boolean {
    return (
      gc.estado === 'expirada' ||
      (!!gc.fecha_expiracion &&
        gc.fecha_expiracion < new Date().toISOString().slice(0, 10))
    );
  }
}
