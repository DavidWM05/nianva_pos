import { DatosComponent, RegistroCabeceraComponent, SectionComponent } from '@nianva/ui-layout';
import { ColumnaLinea, LineaCeldaDirectiva, LineasComponent } from '@nianva/ui-data';
import { CantidadPipe, DineroPipe, FechaHoraPipe } from '@nianva/ui-format';
import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';
import { MatInput } from '@angular/material/input';
import { FormsModule } from '@angular/forms';
import { CampoComponent, InputDineroComponent } from '@nianva/ui-forms';
import { AuthStateService } from '../../../../auth/auth-state.service';
import { LineasCotizacionCambio, LineasCotizacionComponent } from '../../../cotizaciones/lineas-cotizacion/lineas-cotizacion.component';
import { SkeletonComponent } from '@nianva/ui-feedback';
import { BtnEnviarComponent } from '@nianva/ui-forms';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  AuditLogViewerComponent,
  EntidadSelectorComponent,
  RecordTabConfig,
  RecordTabsComponent,
  ToastService,
  mensajeError,
  esErrorNegocio,
  MENSAJE_SUCURSAL_REQUERIDA,
} from '@nianva/ui-shared';

import { BUSCADOR_CLIENTE, BUSCADOR_USUARIO } from '../../../../core/buscadores-entidad.tokens';
import { EstadoPedido, Pedido, PedidoItemPayload, PedidoService, TRANSICIONES_PEDIDO } from '@nianva/domain-delivery';

const ETIQUETAS_ESTADO: Record<EstadoPedido, string> = {
  pendiente: 'Pendiente',
  preparando: 'Preparando',
  en_camino: 'En camino',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

function esNumero(valor: unknown): valor is number {
  return typeof valor === 'number';
}

/**
 * Solo "crear" -- PedidoController no tiene update(). `sucursal_id` nunca
 * se pide en el formulario -- sale del usuario autenticado, mismo criterio
 * que CotizacionFormComponent (PedidoController::store() lo acepta como
 * campo del request, hueco de autoridad que el frontend no explota).
 *
 * Reutiliza LineasCotizacionComponent (Cotizaciones) para los items: igual
 * que ahi, PedidoService::crear() nunca resuelve precio_unitario via
 * PrecioService -- lo manda el frontend tal cual, con VentaService.cotizar()
 * solo como sugerencia inicial. El campo `descuento` que emite se ignora
 * (Pedidos no lo tiene).
 */
// Corrección UI-20 (H7f3): el alta y el detalle comparten el registro, sin edición de documentos guardados.
/**
 * Vista de registro (RecordTabsComponent, obligatorio -- CLAUDE.md §4).
 * Sin permisos de gating: mismo criterio que el resto de módulos nuevos
 * (permisosDe() no encaja con el catálogo real de Pedidos -- ver
 * ver/crear/cambiar_estado/asignar_repartidor en NucleoRolesPermisosSeeder).
 * Se muestran las acciones siempre y el 403 real se ve como toast.
 */
// Corrección UI-20 (H7f3): los datos del documento se muestran en el cuerpo y Auditoría queda en su propia pestaña.
@Component({
  selector: 'nucleo-pedidos-registro',
  standalone: true,
  imports: [
    RegistroComponent,
    RegistroCabeceraComponent,
    SectionComponent,
    DatosComponent,
    LineasComponent,
    LineaCeldaDirectiva,
    DineroPipe,
    FechaHoraPipe,
    CantidadPipe,
    FormsModule,
    MatInput,
    CampoComponent,
    InputDineroComponent,
    LineasCotizacionComponent,
    SkeletonComponent,
    RecordTabsComponent,
    AuditLogViewerComponent,
    EntidadSelectorComponent,
    BtnEnviarComponent,
  ],
  templateUrl: './pedidos-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PedidosRegistroComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly authState = inject(AuthStateService);
  private readonly route = inject(ActivatedRoute);
  private readonly pedidoService = inject(PedidoService);
  private readonly toast = inject(ToastService);

  protected readonly buscadorRepartidor = inject(BUSCADOR_USUARIO);
  protected readonly etiquetasEstado = ETIQUETAS_ESTADO;

  protected readonly tabs: RecordTabConfig[] = [
    { label: 'Auditoría', icon: 'pi pi-history' },
  ];

  protected readonly cargando = signal(true);
  protected readonly pedido = signal<Pedido | null>(null);
  protected readonly cambiandoEstado = signal(false);
  protected readonly asignandoRepartidor = signal(false);

  protected readonly transicionesDisponibles = computed<EstadoPedido[]>(() => {
    const p = this.pedido();

    return p ? TRANSICIONES_PEDIDO[p.estado] : [];
  });

  protected readonly puedeAsignarRepartidor = computed(() => {
    const estado = this.pedido()?.estado;

    return (
      estado !== undefined && estado !== 'entregado' && estado !== 'cancelado'
    );
  });

  protected readonly id = this.route.snapshot.paramMap.get('id');
  protected readonly nuevo = this.id === null;
  protected readonly modo: ModoRegistro = this.nuevo ? 'edicion' : 'lectura';

  protected readonly columnas: ColumnaLinea[] = [
    { campo: 'variante', encabezado: 'Variante' },
    { campo: 'cantidad', encabezado: 'Cantidad', alineacion: 'derecha' },
    { campo: 'precio', encabezado: 'Precio', alineacion: 'derecha' },
    { campo: 'subtotal', encabezado: 'Subtotal', alineacion: 'derecha' },
  ];

  protected cancelar(): void {
    void this.router.navigate(['/pedidos']);
  }

  ngOnInit(): void {
    if (this.id !== null) this.cargar(Number(this.id));
  }

  cambiarEstado(nuevoEstado: EstadoPedido): void {
    const pedido = this.pedido();
    if (!pedido) return;

    this.cambiandoEstado.set(true);

    this.pedidoService.cambiarEstado(pedido.id, nuevoEstado).subscribe({
      next: (actualizado) => {
        this.cambiandoEstado.set(false);
        this.pedido.set(actualizado);
        this.toast.success(
          `Pedido marcado como "${ETIQUETAS_ESTADO[nuevoEstado]}".`,
        );
      },
      error: (error: HttpErrorResponse) => {
        this.cambiandoEstado.set(false);
        this.toast.error(
          mensajeError(error, 'No se pudo cambiar el estado del pedido.'),
        );
      },
    });
  }

  asignarRepartidor(repartidorId: number | null): void {
    const pedido = this.pedido();
    if (!pedido || repartidorId === null) return;

    this.asignandoRepartidor.set(true);

    this.pedidoService.asignarRepartidor(pedido.id, repartidorId).subscribe({
      next: (actualizado) => {
        this.asignandoRepartidor.set(false);
        this.pedido.set(actualizado);
        this.toast.success('Repartidor asignado.');
      },
      error: (error: HttpErrorResponse) => {
        this.asignandoRepartidor.set(false);
        this.toast.error(
          mensajeError(error, 'No se pudo asignar el repartidor.'),
        );
      },
    });
  }

  private cargar(id: number): void {
    this.cargando.set(true);
    this.pedidoService.obtener(id).subscribe({
      next: (pedido) => {
        this.pedido.set(pedido);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false),
    });
  }

  protected readonly buscadorCliente = inject(BUSCADOR_CLIENTE);

  protected readonly clienteId = signal<string | null>(null);
  protected readonly direccionEntrega = signal('');
  protected readonly referencia = signal('');
  protected readonly costoDelivery = signal<number | null>(null);
  protected readonly tiempoEstimado = signal<number | null>(null);
  protected readonly notas = signal('');

  protected readonly items = signal<PedidoItemPayload[]>([]);

  protected readonly guardando = signal(false);

  onLineasCambio(cambio: LineasCotizacionCambio): void {
    this.items.set(
      cambio.items.map((i) => ({
        variante_id: i.variante_id,
        cantidad: i.cantidad,
        precio_unitario: i.precio_unitario,
      })),
    );
  }

  crear(): void {
    if (!this.nuevo || this.guardando()) return;

    const clienteId = this.clienteId();
    if (clienteId === null) {
      this.toast.warn('Selecciona un cliente para continuar.');

      return;
    }

    const sucursalId = this.authState.usuario()?.sucursal_id;
    if (!esNumero(sucursalId)) {
      this.toast.error(
        'No se pudo determinar tu sucursal. Vuelve a iniciar sesión.',
      );

      return;
    }

    this.guardando.set(true);

    this.pedidoService
      .crear({
        cliente_id: clienteId,
        sucursal_id: sucursalId,
        direccion_entrega: this.direccionEntrega().trim() || null,
        referencia: this.referencia().trim() || null,
        costo_delivery: this.costoDelivery() ?? 0,
        tiempo_estimado: this.tiempoEstimado(),
        notas: this.notas().trim() || null,
        items: this.items().length > 0 ? this.items() : undefined,
      })
      .subscribe({
        next: (pedido) => {
          this.guardando.set(false);
          this.toast.success(`Pedido ${pedido.numero_pedido} creado.`);
          this.router.navigate(['/pedidos', pedido.id]);
        },
        error: (error: HttpErrorResponse) => {
          this.guardando.set(false);
          this.toast.error(
            esErrorNegocio(error, 'sucursal_requerida')
              ? MENSAJE_SUCURSAL_REQUERIDA
              : mensajeError(error, 'No se pudo crear el pedido.'),
          );
        },
      });
  }
}
