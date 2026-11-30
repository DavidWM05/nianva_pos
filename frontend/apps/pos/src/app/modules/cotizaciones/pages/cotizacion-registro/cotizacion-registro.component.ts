import { HttpErrorResponse } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { limitesDe } from '@nianva/api-contrato';
import { CantidadPipe, DineroPipe, aCentavos, compararDinero, multiplicarDinero, restarDinero, sumarDinero } from '@nianva/ui-format';
import { BtnEnviarComponent, CampoComponent, InputCantidadComponent, InputDineroComponent, SelectFiltroComponent, aplicarErroresServidor } from '@nianva/ui-forms';
import { FormActionsComponent } from '@nianva/ui-layout';
import { ColumnaLinea, LineaCeldaDirectiva, LineasComponent } from '@nianva/ui-data';
import { DatosComponent, RegistroCabeceraComponent, SectionComponent, TotalesComponent } from '@nianva/ui-layout';
import { SkeletonComponent } from '@nianva/ui-feedback';
import { ModalComponent } from '@nianva/ui-overlays';
import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';
import {
  AuditLogViewerComponent,
  ConfirmDialogService,
  EntidadSelectorComponent,
  MENSAJE_SUCURSAL_REQUERIDA,
  RecordTabConfig,
  RecordTabsComponent,
  ToastService,
  esErrorNegocio,
  mensajeError,
} from '@nianva/ui-shared';
import { MetodoPago, MetodoPagoService, VentaService } from '@nianva/domain-tpv';
import { Cotizacion, CotizacionFormPayload, CotizacionItemPayload, CotizacionService } from '@nianva/domain-cotizaciones';

import { AuthStateService } from '../../../../auth/auth-state.service';
import { IntentoOperacion } from '../../../../core/operaciones/intento-operacion';
import { BUSCADOR_CLIENTE, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../../core/buscadores-entidad.tokens';

/** Limites de cada linea del contrato de POST /cotizaciones (UI-11b). */
const LINEA = limitesDe('/cotizaciones', 'post').items.elemento;

interface LineaCotizacion {
  variante_id: number;
  etiqueta: string;
  cantidad: number;
  precio_unitario: number;
  descuento: number;
}

/**
 * Registro unico de cotizacion (UI-20): /cotizaciones/nuevo abre en edicion y
 * /cotizaciones/:id en lectura. Conserva el alta/edicion, el precio sugerido, la conversion
 * a venta y la anulacion de las pantallas anteriores.
 */
@Component({
  selector: 'nucleo-cotizacion-registro',
  standalone: true,
  imports: [
    AuditLogViewerComponent,
    BtnEnviarComponent,
    CampoComponent,
    DatosComponent,
    CantidadPipe,
    DineroPipe,
    EntidadSelectorComponent,
    FormActionsComponent,
    FormsModule,
    InputCantidadComponent,
    InputDineroComponent,
    LineaCeldaDirectiva,
    LineasComponent,
    MatButton,
    ModalComponent,
    RecordTabsComponent,
    RegistroCabeceraComponent,
    RegistroComponent,
    RouterLink,
    SectionComponent,
    SelectFiltroComponent,
    SkeletonComponent,
    TotalesComponent,
  ],
  templateUrl: './cotizacion-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CotizacionRegistroComponent implements OnInit {
  private readonly ruta = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly cotizacionService = inject(CotizacionService);
  private readonly ventaService = inject(VentaService);
  private readonly metodoPagoService = inject(MetodoPagoService);
  private readonly authState = inject(AuthStateService);
  private readonly confirmar = inject(ConfirmDialogService);
  private readonly toast = inject(ToastService);

  protected readonly buscadorCliente = inject(BUSCADOR_CLIENTE);
  protected readonly buscadorProducto = inject(BUSCADOR_PRODUCTO);
  protected readonly buscadorVariante = inject(BUSCADOR_VARIANTE_DE_PRODUCTO);
  protected readonly limites = limitesDe('/cotizaciones', 'post');

  // DAT-08: el id de la ruta es un ULID; nunca se convierte con Number().
  protected readonly id = this.ruta.snapshot.paramMap.get('id');
  protected readonly nuevo = this.id === null;
  protected readonly modo = signal<ModoRegistro>(
    this.nuevo || this.ruta.snapshot.queryParamMap.get('editar') === '1' ? 'edicion' : 'lectura',
  );
  protected readonly cargando = signal(this.id !== null);
  protected readonly errorCarga = signal(false);
  protected readonly guardando = signal(false);
  // API-07: una llave por operacion; se conserva si el envio falla y se renueva al confirmar.
  private readonly intentoConversion = new IntentoOperacion();
  protected readonly enviandoConversion = signal(false);

  protected readonly cotizacion = signal<Cotizacion | null>(null);
  protected readonly clienteId = signal<string | null>(null);
  protected readonly validezDias = signal(15);
  protected readonly descuentoGlobal = signal(0);
  protected readonly usoCfdi = signal('');
  protected readonly observaciones = signal('');
  protected readonly precioManual = signal(true);
  protected readonly lineas = signal<LineaCotizacion[]>([]);
  readonly formularioLineas = new FormGroup({
    items: new FormArray<FormGroup<{ cantidad: FormControl<number>; precio_unitario: FormControl<number>; descuento: FormControl<number> }>>([]),
  });
  protected readonly gruposLineas = this.formularioLineas.controls.items;

  protected readonly productoSeleccionadoId = signal<number | null>(null);
  protected readonly productoSeleccionadoNombre = signal('');
  protected readonly varianteSeleccionadaId = signal<number | null>(null);
  protected readonly variantes = signal<{ id: number; nombre: string }[]>([]);
  protected readonly cantidadNueva = signal(1);
  protected readonly sugiriendoPrecio = signal(false);

  protected readonly metodosPago = signal<MetodoPago[]>([]);
  protected readonly mostrarConvertir = signal(false);
  protected readonly metodoPagoElegido = signal<number | null>(null);
  protected readonly tabs: RecordTabConfig[] = [{ label: 'Auditoría', icon: 'pi pi-history' }];

  protected readonly columnas: ColumnaLinea[] = [
    { campo: 'descripcion', encabezado: 'Producto', ocultarEnTarjeta: true },
    { campo: 'cantidad', encabezado: 'Cantidad', alineacion: 'derecha' },
    { campo: 'precio', encabezado: 'Precio', alineacion: 'derecha' },
    { campo: 'descuento', encabezado: 'Descuento', alineacion: 'derecha' },
    { campo: 'subtotal', encabezado: 'Subtotal', alineacion: 'derecha' },
  ];

  protected readonly subtotal = computed(() =>
    aCentavos(sumarDinero(...this.lineas().map((linea) => this.subtotalLinea(linea)))) / 100,
  );
  protected readonly total = computed(() => aCentavos(restarDinero(this.subtotal(), this.descuentoGlobal())) / 100);
  protected readonly filasTotales = computed(() => [{ etiqueta: 'Subtotal', valor: this.subtotal() }]);
  /**
   * Vista de registro (RecordTabsComponent, obligatorio para toda entidad
   * raiz -- ver CLAUDE.md §4). "Venta vinculada" y "Convertir a venta" solo
   * aplican segun estado -- no hay meta.permisos en la respuesta real de
   * CotizacionController (ver el reporte de validacion de backend), asi que
   * los botones de accion se muestran siempre que el ESTADO lo permita
   * (pendiente/no vencida), no segun un permiso que el backend no manda
   * hoy -- si el usuario no tiene el permiso real, el backend responde 403
   * y se ve como toast.
   *
   * Correccion UI-20: el registro ya no usa RecordTabsComponent con
   * Cotización/General; usa UI-20 y solo la pestaña Auditoría, colapsada
   * hasta abrirla.
   */
  protected readonly puedeEditar = computed(() => this.nuevo || this.cotizacion()?.estado === 'pendiente');
  protected readonly puedeConvertir = computed(() => {
    const actual = this.cotizacion();
    if (actual === null) return false;
    const noVencida = ! actual.fecha_vencimiento || actual.fecha_vencimiento >= new Date().toISOString().slice(0, 10);
    return actual.estado === 'pendiente' && noVencida && actual.cliente !== null;
  });
  protected readonly puedeAnular = computed(() => this.cotizacion()?.estado === 'pendiente');
  protected readonly opcionesPago = computed(() => this.metodosPago().map((metodo) => ({ label: metodo.nombre, value: metodo.id })));
  protected readonly etiquetaLinea = (linea: LineaCotizacion) => linea.etiqueta;
  protected readonly metadatos = computed(() => {
    const actual = this.cotizacion();
    if (actual === null || this.nuevo || this.modo() === 'edicion') return [];
    return [
      { etiqueta: 'Cliente', valor: actual.cliente?.nombre ?? 'Sin cliente' },
      { etiqueta: 'Fecha', valor: actual.created_at.slice(0, 10) },
      { etiqueta: 'Validez', valor: actual.fecha_vencimiento?.slice(0, 10) ?? 'Sin definir' },
    ];
  });

  ngOnInit(): void {
    this.cotizacionService.permisos?.().subscribe((permisos) => this.precioManual.set(permisos.precio_manual ?? false));
    this.metodoPagoService.listar().subscribe((metodos) => this.metodosPago.set(metodos));

    if (this.id !== null) {
      this.cargar(this.id);
    }
  }

  protected cargar(id: string): void {
    this.cargando.set(true);
    this.errorCarga.set(false);
    this.cotizacionService.obtener(id).subscribe({
      next: (actual) => {
        this.cotizacion.set(actual);
        this.clienteId.set(actual.cliente?.id ?? null);
        this.validezDias.set(actual.validez_dias);
        this.descuentoGlobal.set(Number(actual.descuento));
        this.usoCfdi.set(actual.uso_cfdi ?? '');
        this.observaciones.set(actual.observaciones ?? '');
        this.lineas.set(
          (actual.detalles ?? []).map((detalle) => ({
            variante_id: detalle.variante_id,
            etiqueta: detalle.variante?.nombre ?? `Variante #${detalle.variante_id}`,
            cantidad: Number(detalle.cantidad),
            precio_unitario: Number(detalle.precio_unitario),
            descuento: Number(detalle.descuento),
          })),
        );
        this.sincronizarFormulario();
        this.cargando.set(false);
      },
      error: () => {
        this.cargando.set(false);
        this.errorCarga.set(true);
        this.toast.error('No se pudo cargar la cotización.');
      },
    });
  }

  protected editar(): void {
    this.modo.set('edicion');
  }

  protected cancelar(): void {
    if (this.nuevo) {
      void this.router.navigate(['/cotizaciones']);
      return;
    }

    this.modo.set('lectura');
  }

  protected onProductoSeleccionado(id: number | null): void {
    this.productoSeleccionadoId.set(id);
    this.productoSeleccionadoNombre.set('');
    this.varianteSeleccionadaId.set(null);
    this.variantes.set([]);
    if (id !== null) {
      this.buscadorProducto.obtener(id).subscribe((producto) => this.productoSeleccionadoNombre.set(producto.nombre));
      this.buscadorVariante.hijosDe(id).subscribe((variantes) => this.variantes.set(variantes as { id: number; nombre: string }[]));
    }
  }

  protected onVarianteSeleccionada(id: number | null): void {
    this.varianteSeleccionadaId.set(id);
  }

  protected agregarLinea(): void {
    const varianteId = this.varianteSeleccionadaId();
    if (varianteId === null || this.cantidadNueva() <= 0) return;

    const variante = this.variantes().find((item) => item.id === varianteId);
    const etiqueta = variante?.nombre ?? `Variante #${varianteId}`;
    const nombreProducto = this.productoSeleccionadoNombre() || 'Producto';
    this.sugiriendoPrecio.set(true);
    this.ventaService.cotizar([{ variante_id: varianteId, cantidad: this.cantidadNueva() }]).subscribe({
      next: (resultado) => {
        const item = resultado.items[0];
        this.lineas.update((actuales) => [
          ...actuales,
          {
            variante_id: varianteId,
            etiqueta: `${nombreProducto} (${etiqueta})`,
            cantidad: this.cantidadNueva(),
            precio_unitario: Number(item?.precio_unitario ?? 0),
            descuento: Number(item?.descuento_aplicado ?? 0),
          },
        ]);
        this.sugiriendoPrecio.set(false);
        this.productoSeleccionadoId.set(null);
        this.varianteSeleccionadaId.set(null);
        this.cantidadNueva.set(1);
        this.sincronizarFormulario();
      },
      error: () => {
        this.lineas.update((actuales) => [
          ...actuales,
          { variante_id: varianteId, etiqueta: `${nombreProducto} (${etiqueta})`, cantidad: this.cantidadNueva(), precio_unitario: 0, descuento: 0 },
        ]);
        this.sugiriendoPrecio.set(false);
        this.productoSeleccionadoId.set(null);
        this.varianteSeleccionadaId.set(null);
        this.cantidadNueva.set(1);
        this.sincronizarFormulario();
      },
    });
  }

  protected cambiarCantidad(indice: number, cantidad: number | null): void {
    if (cantidad === null || cantidad <= 0) return;
    this.lineas.update((lineas) => lineas.map((linea, i) => (i === indice ? { ...linea, cantidad } : linea)));
    this.sincronizarFormulario();
  }

  protected cambiarPrecio(indice: number, precio: number | null): void {
    if (! this.precioManual() || precio === null || compararDinero(precio, 0) < 0) return;
    this.lineas.update((lineas) => lineas.map((linea, i) => (i === indice ? { ...linea, precio_unitario: precio } : linea)));
    this.sincronizarFormulario();
  }

  protected cambiarDescuentoLinea(indice: number, descuento: number | null): void {
    if (! this.precioManual() || descuento === null || compararDinero(descuento, 0) < 0) return;
    this.lineas.update((lineas) => lineas.map((linea, i) => (i === indice ? { ...linea, descuento } : linea)));
    this.sincronizarFormulario();
  }

  protected quitarLinea(evento: { indice: number }): void {
    this.lineas.update((lineas) => lineas.filter((_, indice) => indice !== evento.indice));
    this.gruposLineas.removeAt(evento.indice, { emitEvent: false });
  }

  onLineasCambio(cambio: { items: CotizacionItemPayload[]; subtotal: number }): void {
    this.lineas.set(cambio.items.map((item) => ({
      variante_id: item.variante_id,
      etiqueta: `Variante #${item.variante_id}`,
      cantidad: item.cantidad,
      precio_unitario: item.precio_unitario,
      descuento: item.descuento,
    })));
    this.sincronizarFormulario();
  }

  private sincronizarFormulario(): void {
    while (this.gruposLineas.length < this.lineas().length) {
      const linea = this.lineas()[this.gruposLineas.length];
      this.gruposLineas.push(new FormGroup({
        cantidad: new FormControl(linea.cantidad, { nonNullable: true, validators: [Validators.min(LINEA.cantidad.minimum)] }),
        precio_unitario: new FormControl(linea.precio_unitario, { nonNullable: true, validators: [Validators.min(LINEA.precio_unitario.minimum)] }),
        descuento: new FormControl(linea.descuento, { nonNullable: true, validators: [Validators.min(LINEA.descuento.minimum)] }),
      }), { emitEvent: false });
    }
    while (this.gruposLineas.length > this.lineas().length) {
      this.gruposLineas.removeAt(this.gruposLineas.length - 1, { emitEvent: false });
    }
    this.lineas().forEach((linea, indice) => {
      const grupo = this.gruposLineas.at(indice);
      grupo.controls.cantidad.setValue(linea.cantidad, { emitEvent: false });
      grupo.controls.precio_unitario.setValue(linea.precio_unitario, { emitEvent: false });
      grupo.controls.descuento.setValue(linea.descuento, { emitEvent: false });
      if (this.precioManual()) {
        grupo.controls.precio_unitario.enable({ emitEvent: false });
        grupo.controls.descuento.enable({ emitEvent: false });
      } else {
        grupo.controls.precio_unitario.disable({ emitEvent: false });
        grupo.controls.descuento.disable({ emitEvent: false });
      }
    });
  }

  protected subtotalLinea(linea: LineaCotizacion): string {
    return multiplicarDinero(linea.precio_unitario, linea.cantidad, linea.descuento);
  }

  protected guardar(): void {
    if (this.lineas().length === 0 || this.guardando()) {
      this.toast.warn('Agrega al menos un producto a la cotización.');
      return;
    }

    const items: CotizacionItemPayload[] = this.lineas().map((linea) => ({
      variante_id: linea.variante_id,
      cantidad: linea.cantidad,
      precio_unitario: linea.precio_unitario,
      descuento: linea.descuento,
    }));
    const payload: CotizacionFormPayload = {
      cliente_id: this.clienteId(),
      validez_dias: this.validezDias(),
      descuento: this.descuentoGlobal(),
      uso_cfdi: this.usoCfdi().trim() || null,
      observaciones: this.observaciones().trim() || null,
      items,
    };

    /**
     * `sucursal_id` nunca se pide en el formulario -- sale siempre del usuario autenticado
     * (mismo criterio que VentaController/ApartadoController), a pesar de que
     * CotizacionController::store() lo acepta como campo del request (ver el reporte de
     * validacion de backend: ahi es un hueco de autoridad que el backend deberia cerrar
     * resolviendolo el mismo, no algo que el frontend deba explotar).
     */
    const sucursalId = this.authState.usuario()?.sucursal_id;
    if (this.nuevo && typeof sucursalId !== 'number') {
      this.toast.error('No se pudo determinar tu sucursal. Vuelve a iniciar sesión.');
      return;
    }

    this.guardando.set(true);
    const operacion = this.nuevo
      ? this.cotizacionService.crear({ ...payload, sucursal_id: sucursalId as number })
      : this.cotizacionService.actualizar(this.id as string, payload);

    operacion.subscribe({
      next: (actual) => {
        this.guardando.set(false);
        this.toast.success(this.nuevo ? 'Cotización creada.' : 'Cotización actualizada.');
        if (this.nuevo) {
          void this.router.navigate(['/cotizaciones', actual.id]);
        } else {
          this.cotizacion.set(actual);
          this.modo.set('lectura');
        }
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(false);
        aplicarErroresServidor(this.formularioLineas, error);
        this.toast.error(
          esErrorNegocio(error, 'sucursal_requerida')
            ? MENSAJE_SUCURSAL_REQUERIDA
            : mensajeError(error, 'No se pudo guardar la cotización.'),
        );
      },
    });
  }

  protected abrirConvertir(): void {
    this.metodoPagoElegido.set(null);
    this.mostrarConvertir.set(true);
  }

  protected cerrarConvertir(): void {
    this.mostrarConvertir.set(false);
  }

  protected confirmarConvertir(): void {
    const actual = this.cotizacion();
    const metodoPagoId = this.metodoPagoElegido();
    if (actual === null || metodoPagoId === null) return;

    this.enviandoConversion.set(true);
    this.intentoConversion
      .ejecutar({ cotizacion: actual.id, metodo_pago_id: metodoPagoId }, (llave) =>
        this.cotizacionService.convertir(actual.id, metodoPagoId, llave),
      )
      .subscribe({
      next: ({ ventaId }) => {
        this.enviandoConversion.set(false);
        this.mostrarConvertir.set(false);
        this.toast.success('Cotización convertida a venta.');
        void this.router.navigate(['/tpv/ventas', ventaId]);
      },
      error: (error: HttpErrorResponse) => {
        this.enviandoConversion.set(false);
        this.toast.error(mensajeError(error, 'No se pudo convertir la cotización.'));
      },
    });
  }

  protected async anular(): Promise<void> {
    const actual = this.cotizacion();
    if (actual === null) return;
    const confirmado = await this.confirmar.confirm({
      message: `¿Anular la cotización ${actual.numero_cotizacion}? Esta acción no se puede deshacer.`,
      header: 'Anular cotización',
      severity: 'danger',
    });
    if (! confirmado) return;

    this.cotizacionService.anular(actual.id).subscribe({
      next: () => {
        this.toast.success('Cotización anulada.');
        this.cargar(actual.id);
      },
      error: (error: HttpErrorResponse) =>
        this.toast.error(mensajeError(error, 'No se pudo anular la cotización.')),
    });
  }
}
