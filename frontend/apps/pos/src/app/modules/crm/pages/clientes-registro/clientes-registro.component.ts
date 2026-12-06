import { NgTemplateOutlet } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  OnInit,
  ViewChild,
  computed,
  effect,
  inject,
  signal,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { ActivatedRoute, Router } from '@angular/router';
import { limitesDe } from '@nianva/api-contrato';
import { BotonCrearComponent } from '@nianva/ui-actions';
import {
  CambioListado,
  ColumnaListado,
  MetaListado,
  TablaComponent,
} from '@nianva/ui-data';
import {
  AlertComponent,
  SkeletonComponent,
  ToastService,
  conUmbral,
} from '@nianva/ui-feedback';
import { CampoComponent, SelectFiltroComponent } from '@nianva/ui-forms';
import { CuentaCobrarService } from '@nianva/domain-cuentas-cobrar';
import { SesionActualService } from '@nianva/domain-sesion';
import { CantidadPipe, DineroPipe, FechaHoraPipe } from '@nianva/ui-format';
import {
  DatosComponent,
  PageComponent,
  RegistroCabeceraComponent,
  SectionComponent,
} from '@nianva/ui-layout';
import { ModalComponent } from '@nianva/ui-overlays';
import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';
import {
  AuditLogViewerComponent,
  RecordTabConfig,
  RecordTabsComponent,
  mensajeError,
} from '@nianva/ui-shared';
import {
  Cliente,
  ClienteFormPayload,
  ClienteService,
  CrmAvanzadoService,
  CrmInteraccion,
  LoyaltyResumen,
  LoyaltyTransaccion,
  TipoInteraccion,
  VentaResumen,
} from '@nianva/domain-crm';

import { ClienteFormComponent } from '../../cliente-form/cliente-form.component';

const ICONO_POR_TIPO: Record<TipoInteraccion, string> = {
  llamada: 'Llamada',
  email: 'Email',
  whatsapp: 'WhatsApp',
  nota: 'Nota',
  visita: 'Visita',
};

const TIPOS_INTERACCION: { label: string; value: TipoInteraccion }[] = [
  { label: 'Llamada', value: 'llamada' },
  { label: 'Email', value: 'email' },
  { label: 'WhatsApp', value: 'whatsapp' },
  { label: 'Nota', value: 'nota' },
  { label: 'Visita', value: 'visita' },
];

/**
 * Vista dedicada, no modal (ver el reporte del punto 1): cliente es una
 * entidad raiz. Al guardar, navega al detalle recien creado (mismo patron
 * que ProductoCrearComponent/ApartadoFormComponent).
 *
 * Correccion UI-20: crear y editar comparten ClientesRegistroComponent; /nuevo
 * arranca en edicion y /:id en lectura, con Editar y Cancelar en la barra.
 */
/**
 * Vista de registro del modulo CRM -- General (formulario editable),
 * Historial de ventas (lectura), Interacciones y Loyalty/Puntos (extension
 * CrmAvanzado, ver el reporte), Auditoria (@defer on viewport, mismo
 * patron ya validado en el demo de scaffolding).
 *
 * Interacciones/Loyalty se cargan de una vez en ngOnInit (no al cambiar de
 * pestana) -- mismo criterio que "Historial de ventas": RecordTabsComponent
 * ya instancia todos los <ng-template> a la vez via ngTemplateOutlet, asi
 * que no hay ahorro real en diferir la carga hasta seleccionar la pestana.
 *
 * "+ Nueva Interacción" y "Ajustar Puntos" se muestran siempre (sin
 * meta.permisos que gatee estas 2 acciones -- CrmAvanzadoController no lo
 * expone hoy, a diferencia del resto de endpoints de Nucleo). Si el
 * usuario no tiene el permiso, el backend responde 403 y se muestra como
 * toast -- ver mensajeError(). No se oculta el boton con una lista de
 * roles hardcodeada (ver regla de permisos del reporte).
 *
 * Correccion UI-20: los datos generales salen de la pestana General y viven en
 * el cuerpo, fuera de cualquier tabpanel; quedan Historial de ventas,
 * Interacciones, Loyalty / Puntos y Auditoria, en ese orden. El nombre solo
 * aparece en el h1 de la cabecera.
 */
@Component({
  selector: 'nucleo-clientes-registro',
  standalone: true,
  imports: [
    AlertComponent,
    AuditLogViewerComponent,
    BotonCrearComponent,
    CampoComponent,
    CantidadPipe,
    ClienteFormComponent,
    DatosComponent,
    DineroPipe,
    FechaHoraPipe,
    FormsModule,
    MatButton,
    ModalComponent,
    NgTemplateOutlet,
    PageComponent,
    RecordTabsComponent,
    RegistroCabeceraComponent,
    RegistroComponent,
    SectionComponent,
    SelectFiltroComponent,
    SkeletonComponent,
    TablaComponent,
  ],
  templateUrl: './clientes-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClientesRegistroComponent implements OnInit {
  /** Límites de los cuerpos de interacción y ajuste de puntos, leídos del contrato (UI-11b). */
  protected readonly limitesInteraccion = limitesDe('/clientes/{cliente}/interacciones', 'post');
  protected readonly limitesAjuste = limitesDe('/clientes/{cliente}/loyalty/ajustar', 'post');
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly clienteService = inject(ClienteService);
  private readonly crmAvanzadoService = inject(CrmAvanzadoService);
  private readonly toast = inject(ToastService);

  @ViewChild(ClienteFormComponent) private formulario?: ClienteFormComponent;

  protected readonly id = this.ruta.snapshot.paramMap.get('id');
  protected readonly nuevo = this.id === null;
  protected readonly modo = signal<ModoRegistro>(this.nuevo ? 'edicion' : 'lectura');
  protected readonly estado = signal<'listo' | 'cargando' | 'error'>(this.nuevo ? 'listo' : 'cargando');
  private readonly injector = inject(Injector);
  private readonly sesion = inject(SesionActualService);
  protected readonly creditoDisponible = signal<string | null>(null);
  protected readonly cliente = signal<Cliente | null>(null);
  private readonly permisoEditar = signal(false);
  protected readonly puedeEditar = computed(
    () => !this.nuevo && this.permisoEditar() && this.cliente()?.es_sistema !== true,
  );
  protected readonly guardando = signal(false);
  protected readonly titulo = computed(() => this.cliente()?.nombre ?? 'Nuevo cliente');
  protected readonly tabs: RecordTabConfig[] = [
    { label: 'Historial de ventas', icon: 'pi pi-shopping-cart' },
    { label: 'Interacciones', icon: 'pi pi-comments' },
    { label: 'Loyalty / Puntos', icon: 'pi pi-star' },
    { label: 'Auditoría', icon: 'pi pi-history' },
  ];

  protected readonly tiposInteraccion = TIPOS_INTERACCION;
  protected readonly iconoPorTipo = ICONO_POR_TIPO;

  protected readonly ventas = signal<VentaResumen[]>([]);
  protected readonly cargandoVentas = signal(true);

  // -- Interacciones --
  protected readonly interacciones = signal<CrmInteraccion[]>([]);
  protected readonly cargandoInteracciones = signal(true);
  protected readonly mostrarNuevaInteraccion = signal(false);
  protected readonly tipoNuevaInteraccion = signal<TipoInteraccion>('llamada');
  protected readonly observacionNuevaInteraccion = signal('');
  protected readonly guardandoInteraccion = signal(false);

  // -- Loyalty / Puntos --
  protected readonly loyalty = signal<LoyaltyResumen | null>(null);
  protected readonly cargandoLoyalty = signal(true);
  protected readonly mostrarAjustePuntos = signal(false);
  protected readonly puntosAjuste = signal<number | null>(null);
  protected readonly motivoAjuste = signal('');
  protected readonly ajustandoPuntos = signal(false);

  protected readonly errorVentas = signal(false);
  protected readonly errorInteracciones = signal(false);
  protected readonly errorLoyalty = signal(false);
  protected readonly indicadorInteraccion = conUmbral(this.guardandoInteraccion);
  protected readonly indicadorPuntos = conUmbral(this.ajustandoPuntos);
  protected readonly paginaVentas = signal<CambioListado>({
    page: 1,
    rows: 25,
    sortField: null,
    sortOrder: null,
  });
  protected readonly paginaPuntos = signal<CambioListado>({
    page: 1,
    rows: 25,
    sortField: null,
    sortOrder: null,
  });
  protected readonly columnasVentas: ColumnaListado<VentaResumen>[] = [
    { tipo: 'fechaHora', campo: 'fecha', encabezado: 'Fecha' },
    { tipo: 'dinero', campo: 'total', encabezado: 'Total' },
    { tipo: 'estado', campo: 'estado', encabezado: 'Estado', entidad: 'venta' },
  ];
  protected readonly columnasPuntos: ColumnaListado<LoyaltyTransaccion>[] = [
    { tipo: 'fechaHora', campo: 'created_at', encabezado: 'Fecha' },
    { tipo: 'texto', campo: 'tipo', encabezado: 'Tipo' },
    { tipo: 'cantidad', campo: 'puntos', encabezado: 'Puntos', unidad: 'puntos' },
    { tipo: 'texto', campo: 'referencia_tabla', encabezado: 'Referencia' },
  ];
  protected readonly metaVentas = computed<MetaListado>(() => ({
    total: this.ventas().length,
    page: this.paginaVentas().page,
    rows: this.paginaVentas().rows,
    filtros_aplicados: {},
    permisos: {},
  }));
  protected readonly metaPuntos = computed<MetaListado>(() => ({
    total: this.loyalty()?.historial.length ?? 0,
    page: this.paginaPuntos().page,
    rows: this.paginaPuntos().rows,
    filtros_aplicados: {},
    permisos: {},
  }));
  protected readonly filasVentas = computed(() =>
    this.ventas().slice(
      (this.paginaVentas().page - 1) * this.paginaVentas().rows,
      this.paginaVentas().page * this.paginaVentas().rows,
    ),
  );
  protected readonly filasPuntos = computed(() =>
    (this.loyalty()?.historial ?? []).slice(
      (this.paginaPuntos().page - 1) * this.paginaPuntos().rows,
      this.paginaPuntos().page * this.paginaPuntos().rows,
    ),
  );

  constructor() {
    effect((limpiar) => {
      const cliente = this.cliente();
      const acceso = this.sesion.sesion() !== null && this.sesion.visible('ventas.credito', 'cxc', 'credito_clientes');
      this.creditoDisponible.set(null);
      if (cliente === null || cliente.es_sistema || cliente.limite_credito == null || !acceso) return;

      const consulta = this.injector.get(CuentaCobrarService).creditoCliente(cliente.id).subscribe({
        next: ({ credito_disponible }) => this.creditoDisponible.set(credito_disponible),
        error: (error: unknown) => this.toast.error(mensajeError(error, 'No se pudo consultar el crédito disponible.')),
      });
      limpiar(() => consulta.unsubscribe());
    });
  }

  ngOnInit(): void {
    if (!this.nuevo) this.cargar();
  }

  protected cargar(): void {
    this.estado.set('cargando');
    // DAT-08: el parámetro de la ruta es el ulid; nunca Number().
    const id = this.id ?? '';

    this.clienteService.obtener(id).subscribe({
      next: ({ cliente, permisos }) => {
        this.cliente.set(cliente);
        this.permisoEditar.set(permisos.editar);
        this.estado.set('listo');
      },
      error: () => this.estado.set('error'),
    });

    this.cargarVentas(id);
    this.cargarInteracciones(id);
    this.cargarLoyalty(id);
  }

  protected editar(): void {
    if (this.puedeEditar()) this.modo.set('edicion');
  }

  protected cancelar(): void {
    if (this.nuevo) {
      void this.router.navigate(['/crm/clientes']);
      return;
    }

    this.modo.set('lectura');
  }

  onGuardar(payload: ClienteFormPayload): void {
    if (this.guardando() || this.modo() !== 'edicion' || (!this.nuevo && !this.puedeEditar())) return;

    this.guardando.set(true);

    if (this.nuevo) {
      this.clienteService.crear(payload).subscribe({
        next: (cliente) => {
          this.guardando.set(false);
          this.toast.success('Cliente creado.');
          void this.router.navigate(['/crm/clientes', cliente.id]);
        },
        error: (error: HttpErrorResponse) => {
          this.guardando.set(false);
          if (error.status === 422 && error.error?.errors) {
            this.formulario?.setServerErrors(error.error.errors);
          } else {
            this.toast.error('No se pudo crear el cliente.');
          }
        },
      });
      return;
    }

    const actual = this.cliente();
    if (actual === null) {
      this.guardando.set(false);
      return;
    }

    this.clienteService.actualizar(actual.id, payload).subscribe({
      next: (actualizado) => {
        this.cliente.set(actualizado);
        this.guardando.set(false);
        this.modo.set('lectura');
        this.toast.success('Cambios guardados.');
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(false);
        if (error.status === 422 && error.error?.errors) {
          this.formulario?.setServerErrors(error.error.errors);
        } else {
          this.toast.error('No se pudo guardar el cliente.');
        }
      },
    });
  }

  abrirNuevaInteraccion(): void {
    this.tipoNuevaInteraccion.set('llamada');
    this.observacionNuevaInteraccion.set('');
    this.mostrarNuevaInteraccion.set(true);
  }

  cerrarNuevaInteraccion(): void {
    this.mostrarNuevaInteraccion.set(false);
  }

  guardarInteraccion(): void {
    const cliente = this.cliente();
    const observacion = this.observacionNuevaInteraccion().trim();
    if (!cliente || !observacion) return;

    this.guardandoInteraccion.set(true);

    this.crmAvanzadoService
      .crearInteraccion(cliente.id, { tipo: this.tipoNuevaInteraccion(), observacion })
      .subscribe({
        next: (interaccion) => {
          this.interacciones.update((actuales) => [interaccion, ...actuales]);
          this.guardandoInteraccion.set(false);
          this.mostrarNuevaInteraccion.set(false);
          this.toast.success('Interacción registrada.');
        },
        error: (error: HttpErrorResponse) => {
          this.guardandoInteraccion.set(false);
          this.toast.error(mensajeError(error, 'No se pudo registrar la interacción.'));
        },
      });
  }

  abrirAjustePuntos(): void {
    this.puntosAjuste.set(null);
    this.motivoAjuste.set('');
    this.mostrarAjustePuntos.set(true);
  }

  cerrarAjustePuntos(): void {
    this.mostrarAjustePuntos.set(false);
  }

  confirmarAjustePuntos(): void {
    const cliente = this.cliente();
    const puntos = this.puntosAjuste();
    const motivo = this.motivoAjuste().trim();
    if (!cliente || puntos === null || puntos === 0 || !motivo) return;

    this.ajustandoPuntos.set(true);

    this.crmAvanzadoService.ajustarPuntos(cliente.id, { puntos, motivo }).subscribe({
      next: () => {
        this.ajustandoPuntos.set(false);
        this.mostrarAjustePuntos.set(false);
        this.toast.success('Puntos ajustados.');
        // Vuelve a pedir el resumen completo (saldo + historial) en vez de
        // aplicar el delta localmente -- puntos_acumulados solo sube en
        // ajustes positivos (ver CrmAvanzadoService::ajustarPuntos() en el
        // backend), replicar esa regla aqui duplicaria logica de negocio
        // que ya vive del lado correcto.
        this.cargarLoyalty(cliente.id);
      },
      error: (error: HttpErrorResponse) => {
        this.ajustandoPuntos.set(false);
        this.toast.error(mensajeError(error, 'No se pudo ajustar los puntos.'));
      },
    });
  }

  protected cargarVentas(id: string): void {
    this.cargandoVentas.set(true);
    this.errorVentas.set(false);
    this.clienteService.ventas(id).subscribe({
      next: (ventas) => {
        this.ventas.set(ventas);
        this.cargandoVentas.set(false);
      },
      error: () => {
        this.cargandoVentas.set(false);
        this.errorVentas.set(true);
      },
    });
  }

  protected cargarInteracciones(clienteId: string): void {
    this.errorInteracciones.set(false);
    this.cargandoInteracciones.set(true);
    this.crmAvanzadoService.interacciones(clienteId).subscribe({
      next: (interacciones) => {
        this.interacciones.set(interacciones);
        this.cargandoInteracciones.set(false);
      },
      error: () => {
        this.cargandoInteracciones.set(false);
        this.errorInteracciones.set(true);
      },
    });
  }

  protected cargarLoyalty(clienteId: string): void {
    this.errorLoyalty.set(false);
    this.cargandoLoyalty.set(true);
    this.crmAvanzadoService.loyalty(clienteId).subscribe({
      next: (loyalty) => {
        this.loyalty.set(loyalty);
        this.cargandoLoyalty.set(false);
      },
      error: () => {
        this.cargandoLoyalty.set(false);
        this.errorLoyalty.set(true);
      },
    });
  }
}
