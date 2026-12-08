import { LotesProductoComponent } from '../../lotes-producto.component';
import { SalidaLoteComponent } from '../../salida-lote.component';
import { SesionActualService } from '@nianva/domain-sesion';
import { MayoreoVarianteComponent } from '../../mayoreo-variante/mayoreo-variante.component';
import { DineroPipe, PorcentajePipe } from '@nianva/ui-format';
import { ModoRegistro, RegistroComponent } from '@nianva/ui-registro';
import { PresentacionesComponent } from '../../presentaciones/presentaciones.component';
import { BotonCrearComponent } from '@nianva/ui-actions';
import { CampoComponent, InputArchivoComponent, SelectFiltroComponent } from '@nianva/ui-forms';
import {
  DatosComponent,
  RegistroCabeceraComponent,
  SectionComponent,
} from '@nianva/ui-layout';
import { AlertComponent, SkeletonComponent } from '@nianva/ui-feedback';
import { ModalComponent } from '@nianva/ui-overlays';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  Injector,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import {
  AuditLogViewerComponent,
  RecordTabConfig,
  RecordTabsComponent,
  ToastService,
  leerErrorNegocio,
  mensajeError,
} from '@nianva/ui-shared';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Observable, of, switchMap, tap } from 'rxjs';

import {
  CompraFormComponent,
  CompraFormValue,
} from '../../compra-form/compra-form.component';
import { etiquetasDeCompra, type LineaEtiquetaProducto } from '../../etiquetas/etiquetas-compra';
import { type Atributo, CompraFormPayload, CompraService, type MotivoAjuste, MotivoAjusteService, MovimientoKardex, Producto, ProductoFormPayload, ProductoService, ProductoVariante, ProveedorFormPayload, ProveedorSimple, VarianteFormPayload } from '@nianva/domain-inventario';
import { ConfiguracionService } from '@nianva/domain-configuracion';
import { KardexListComponent } from '../../kardex-list/kardex-list.component';
import { ProductoFormComponent } from '../../producto-form/producto-form.component';
import { ProveedorFormComponent } from '../../proveedor-form/proveedor-form.component';
import { VarianteFormComponent } from '../../variante-form/variante-form.component';
import { VariantesListComponent } from '../../variantes-list/variantes-list.component';
import { IntentoOperacion } from '../../../../core/operaciones/intento-operacion';
import { BUSCADOR_UNIDAD_MEDIDA } from '../../../../core/buscadores-entidad.tokens';
import { AYUDA_UNIDAD, UnidadElegible, aUnidadesElegibles, idPorAbreviatura, opcionesUnidad } from '../../unidad-variante/unidades-variante';

/**
 * Vista dedicada, no modal (ver el reporte del punto 1): producto es una
 * entidad raiz, igual que cliente/regla de precio/cupon -- el modal queda
 * reservado para sub-recursos anidados (variante dentro de producto,
 * abono dentro de apartado). Al guardar, navega al detalle recien creado
 * (mismo patron que ApartadoFormComponent).
 */
// UI-20: el registro unifica alta y detalle.

/**
 * Vista de registro de Inventario -- General (formulario + variantes con
 * su stock por sucursal), Kardex (de la variante seleccionada), Auditoria
 * (@defer on viewport, igual que en Crm). Kardex NO usa @defer: el
 * encargo solo lo pide para Auditoria; aqui simplemente se recarga cada
 * vez que cambia la variante seleccionada.
 *
 * "Registrar compra" (ver el reporte del bug "no puedo ingresar stock")
 * vive aqui, por variante, en vez de en una pantalla propia -- es la unica
 * forma de ingresar stock inicial en todo el sistema. Requiere al menos un
 * proveedor existente (ver ProveedorFormComponent, alta rapida desde el
 * mismo modal).
 */
// UI-20: Datos generales y Variantes van en el cuerpo.
@Component({
  selector: 'nucleo-productos-registro',
  standalone: true,
  imports: [
    FormsModule,
    PresentacionesComponent,
    RecordTabsComponent,
    ProductoFormComponent,
    InputArchivoComponent,
    VariantesListComponent,
    VarianteFormComponent,
    MayoreoVarianteComponent,
    KardexListComponent,
    LotesProductoComponent,
    SalidaLoteComponent,
    AuditLogViewerComponent,
    CompraFormComponent,
    ProveedorFormComponent,
    BotonCrearComponent,
    CampoComponent,
    SelectFiltroComponent,
    ReactiveFormsModule,
    DatosComponent,
    RegistroCabeceraComponent,
    RegistroComponent,
    DineroPipe,
    PorcentajePipe,
    SectionComponent,
    AlertComponent,
    SkeletonComponent,
    ModalComponent,
  ],
  templateUrl: './productos-registro.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProductosRegistroComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);
  protected readonly nuevo = this.route.snapshot.paramMap.get('id') === null;
  protected readonly modo = signal<ModoRegistro>(this.nuevo ? 'edicion' : 'lectura');
  private readonly productoService = inject(ProductoService);
  private get compraService(): CompraService { return this.injector.get(CompraService); }
  private readonly toast = inject(ToastService);
  // Inventario->Configuracion, excepcion documentada igual que
  // CajaController->GastoService en el backend (ver ese docblock): esta
  // pagina orquesta la lectura de un flag de otro modulo, VarianteFormComponent
  // en si mismo no conoce Configuracion, solo recibe un boolean por @Input.
  private get configuracionService(): ConfiguracionService { return this.injector.get(ConfiguracionService); }
  // API-07: una llave por operacion; se conserva si el envio falla y se renueva al confirmar.
  private readonly intentoCompra = new IntentoOperacion();

  @ViewChild(ProductoFormComponent)
  private formularioProducto?: ProductoFormComponent;
  private readonly sesionMayoreo = inject(SesionActualService);
  protected readonly puedeVerMayoreo = computed(() =>
    (this.sesionMayoreo.sesion()?.permisos.includes('reglas_precio.ver') ?? false)
      && this.sesionMayoreo.concedida('cupones_promociones_mayoreo'),
  );
  protected readonly puedeEditarMayoreo = computed(() =>
    (this.sesionMayoreo.sesion()?.permisos.includes('reglas_precio.editar') ?? false)
      && !this.sesionMayoreo.soloLectura(),
  );

  @ViewChild(VarianteFormComponent)
  private formularioVariante?: VarianteFormComponent;
  @ViewChild(CompraFormComponent)
  private formularioCompra?: CompraFormComponent;
  @ViewChild(ProveedorFormComponent)
  private formularioProveedor?: ProveedorFormComponent;

  protected readonly tabs = computed<RecordTabConfig[]>(() => [
    { label: 'Kardex', icon: 'pi pi-list' },
    { label: 'Auditoría', icon: 'pi pi-history' },
    ...(this.producto()?.maneja_lotes ? [{ label: 'Lotes', icon: 'pi pi-calendar' }] : []),
  ]);
  protected readonly varianteEnSalida = signal<ProductoVariante | null>(null);
  /** D28: los motivos activos que ofrece la salida de lote; se piden al abrirla. */
  protected readonly motivosAjuste = signal<MotivoAjuste[]>([]);
  private readonly motivoAjusteService = inject(MotivoAjusteService);
  protected readonly diasAvisoNegocio = signal(30);

  protected readonly etiquetasCompra = signal<LineaEtiquetaProducto[]>([]);
  protected readonly producto = signal<Producto | null>(null);
  protected readonly puedeEditar = signal(false);
  protected readonly puedeEliminar = signal(false);
  protected readonly puedeRegistrarCompra = signal(false);
  protected readonly cargando = signal(true);

  protected readonly guardando = signal(false);
  protected readonly guardandoImagen = signal(false);
  protected readonly nombreImagen = signal<string | null>(null);
  protected readonly guardandoVariante = signal(false);
  protected readonly error = signal(false);
  protected readonly errorKardex = signal(false);
  protected readonly opcionesVariantes = computed(() =>
    (this.producto()?.variantes ?? []).map((v) => ({
      label: v.nombre ?? 'Variante #' + v.id,
      value: v.id,
    })),
  );

  protected readonly variantePresentaciones = signal<ProductoVariante | null>(null);
  protected readonly mostrarFormularioVariante = signal(false);
  protected readonly varianteEnEdicion = signal<ProductoVariante | null>(null);
  protected readonly codigoBarrasAutomatico = signal(false);

  /** D5: unidades para la variante (sin el catálogo de unidades queda vacía y no se ofrece). */
  private readonly buscadorUnidad = inject(BUSCADOR_UNIDAD_MEDIDA, { optional: true });
  protected readonly unidades = signal<UnidadElegible[]>([]);
  private readonly abreviaturaPorDefecto = signal<string | null>(null);
  protected readonly unidadPorDefecto = computed(() => idPorAbreviatura(this.unidades(), this.abreviaturaPorDefecto()));
  protected readonly opcionesUnidad = computed(() => opcionesUnidad(this.unidades()));
  protected readonly ayudaUnidad = AYUDA_UNIDAD;
  /** D5: con una sola variante, su unidad se elige en el formulario del producto. */
  protected readonly varianteUnica = computed(() => {
    const variantes = this.producto()?.variantes ?? [];

    return variantes.length === 1 ? variantes[0] : null;
  });
  protected readonly unidadUnica = new FormControl<number | null>(null);
  /** ARQ-07: atributos con sus valores para el formulario de variante (resolver de la ruta). */
  protected readonly atributosVariante: Atributo[] =
    this.route.snapshot.data?.['atributos'] ?? [];

  protected readonly varianteSeleccionadaId = signal<number | null>(null);
  protected readonly kardex = signal<MovimientoKardex[]>([]);
  protected readonly cargandoKardex = signal(false);

  protected readonly mostrarFormularioCompra = signal(false);
  protected readonly varianteEnCompra = signal<ProductoVariante | null>(null);
  /** D18: el precio vigente de la variante (o el del producto si no tiene) contra el costo de la compra. */
  protected readonly referenciaCompra = computed(() => {
    const producto = this.producto();
    if (producto === null) return null;

    return { ...producto, precio_venta: this.varianteEnCompra()?.precio_venta ?? producto.precio_venta };
  });
  protected readonly proveedores = signal<ProveedorSimple[]>([]);
  protected readonly registrandoCompra = signal(false);

  protected readonly mostrarFormularioProveedor = signal(false);
  protected readonly guardandoProveedor = signal(false);

  private productoId!: number;

  ngOnInit(): void {
    this.configuracionService.publica(true).subscribe({
      next: (config) => {
        this.codigoBarrasAutomatico.set(config.codigo_barras_automatico);
        this.abreviaturaPorDefecto.set(config.unidad_por_defecto ?? null);
        this.diasAvisoNegocio.set(config.dias_aviso_caducidad ?? 30);
      },
      error: () => this.diasAvisoNegocio.set(30),
    });

    this.buscadorUnidad?.buscar('').subscribe({
      next: (lista) => this.unidades.set(aUnidadesElegibles(lista)),
      error: () => this.unidades.set([]),
    });

    if (this.nuevo) return;
    this.productoId = Number(this.route.snapshot.paramMap.get('id'));
    this.cargarProducto();
  }

  reintentar(): void {
    this.cargarProducto();
  }

  private cargarProducto(): void {
    this.error.set(false);
    this.cargando.set(true);
    this.productoService.obtener(this.productoId).subscribe({
      next: ({ producto, permisos }) => {
        this.producto.set(producto);
        const variantes = producto.variantes ?? [];
        this.unidadUnica.reset(variantes.length === 1 ? (variantes[0].unidad_medida_id ?? null) : null);
        this.puedeEditar.set(permisos.editar);
        this.puedeEliminar.set(permisos.eliminar);
        this.puedeRegistrarCompra.set(permisos.compras_crear ?? false);
        this.cargando.set(false);

        if (variantes.length > 0 && this.varianteSeleccionadaId() === null) {
          this.seleccionarVariante(variantes[0].id);
        }
      },
      error: () => {
        this.cargando.set(false);
        this.error.set(true);
      },
    });
  }

  protected editar(): void {
    if (this.puedeEditar()) this.modo.set('edicion');
  }

  protected cancelar(): void {
    if (this.guardando()) return;
    if (this.nuevo) void this.router.navigate(['/inventario/productos']);
    else this.modo.set('lectura');
  }

  protected cambiarImagen(archivo: File | null): void {
    const producto = this.producto();
    if (!producto || !this.puedeEditar() || this.modo() !== 'edicion' || this.guardando() || this.guardandoImagen()) {
      return;
    }

    this.guardandoImagen.set(true);
    const peticion = archivo
      ? this.productoService.subirImagen(producto.id, archivo)
      : this.productoService.quitarImagen(producto.id);
    peticion.subscribe({
      next: (actualizado) => {
        this.producto.update((actual) => actual ? { ...actual, imagen_url: actualizado.imagen_url } : actual);
        this.nombreImagen.set(archivo?.name ?? null);
        this.guardandoImagen.set(false);
      },
      error: () => {
        this.toast.error('No se pudo cambiar la imagen del producto.');
        this.guardandoImagen.set(false);
      },
    });
  }

  onGuardar(payload: ProductoFormPayload): void {
    if (this.guardando() || this.modo() !== 'edicion') return;
    if (this.nuevo) {
      this.crearProducto(payload);
      return;
    }
    const producto = this.producto();
    if (!producto || !this.puedeEditar()) {
      return;
    }

    this.guardando.set(true);

    const unica = this.varianteUnica();
    const unidad = this.unidadUnica.value;
    const varianteACambiar = unica !== null && this.unidades().length > 0 && unidad !== (unica.unidad_medida_id ?? null) ? unica.id : null;

    let unidadGuardada = false;
    // D5: la unidad es de la variante; se guarda antes del producto y solo si cambió. Es lo único
    // que puede rechazarse por unidad_variante_con_movimientos: si falla, no se guardó nada.
    const unidadPrimero: Observable<unknown> = varianteACambiar === null
      ? of(null)
      : this.productoService.actualizarVariante(varianteACambiar, { unidad_medida_id: unidad }).pipe(
        tap(() => {
          unidadGuardada = true;
          this.producto.update((actual) => actual && {
            ...actual,
            variantes: actual.variantes?.map((v) => (v.id === varianteACambiar ? { ...v, unidad_medida_id: unidad } : v)),
          });
        }),
      );

    unidadPrimero.pipe(
      switchMap(() => this.productoService.actualizar(producto.id, payload)),
    ).subscribe({
      next: () => {
        this.guardando.set(false);
        this.toast.success('Cambios guardados.');
        this.modo.set('lectura');
        this.cargarProducto();
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(false);

        if (unidadGuardada) {
          this.toast.error(`La unidad de medida se guardó, pero el producto no: ${mensajeError(error, 'No se pudo guardar el producto.')}`);
        }
        if (error.status === 422 && error.error?.errors) {
          this.formularioProducto?.setServerErrors(error.error.errors);
        } else if (!unidadGuardada) {
          const negocio = leerErrorNegocio(error);
          this.toast.error(negocio?.codigo === 'producto_con_existencia_en_lotes' || negocio?.codigo === 'unidad_variante_con_movimientos'
            ? negocio.mensaje
            : 'No se pudo guardar el producto.');
        }
      },
    });
  }

  abrirNuevaVariante(): void {
    this.varianteEnEdicion.set(null);
    this.mostrarFormularioVariante.set(true);
  }

  abrirEdicionVariante(variante: ProductoVariante): void {
    this.varianteEnEdicion.set(variante);
    this.mostrarFormularioVariante.set(true);
  }

  cerrarFormularioVariante(): void {
    this.mostrarFormularioVariante.set(false);
  }

  onGuardarVariante(payload: VarianteFormPayload): void {
    this.guardandoVariante.set(true);
    const enEdicion = this.varianteEnEdicion();
    const observable = enEdicion
      ? this.productoService.actualizarVariante(enEdicion.id, payload)
      : this.productoService.crearVariante(this.productoId, payload);

    observable.subscribe({
      next: () => {
        this.guardandoVariante.set(false);
        this.mostrarFormularioVariante.set(false);
        this.toast.success(
          enEdicion ? 'Variante actualizada.' : 'Variante creada.',
        );
        this.cargarProducto();
      },
      error: (error: HttpErrorResponse) => {
        this.guardandoVariante.set(false);
        if (error.status === 422 && error.error?.errors) {
          this.formularioVariante?.setServerErrors(error.error.errors);
        } else {
          this.toast.error('No se pudo guardar la variante.');
        }
      },
    });
  }

  onDesactivarVariante(variante: ProductoVariante): void {
    this.productoService
      .desactivarVariante(variante.id)
      .subscribe(() => this.cargarProducto());
  }

  seleccionarVariante(varianteId: number): void {
    this.varianteSeleccionadaId.set(varianteId);
    this.cargandoKardex.set(true);
    this.errorKardex.set(false);

    this.productoService.kardex(varianteId).subscribe({
      next: (movimientos) => {
        this.kardex.set(movimientos);
        this.cargandoKardex.set(false);
      },
      error: () => {
        this.cargandoKardex.set(false);
        this.errorKardex.set(true);
      },
    });
  }

  abrirModalCompra(variante: ProductoVariante): void {
    this.varianteEnCompra.set(variante);
    this.mostrarFormularioCompra.set(true);
    this.cargarProveedores();
  }

  cerrarModalCompra(): void {
    this.mostrarFormularioCompra.set(false);
  }

  private cargarProveedores(): void {
    this.compraService
      .proveedores()
      .subscribe((proveedores) => this.proveedores.set(proveedores));
  }

  protected abrirSalida(variante: ProductoVariante): void {
    this.motivosAjuste.set([]);
    this.motivoAjusteService.activos().subscribe({
      next: (motivos) => this.motivosAjuste.set(motivos),
      error: () => this.toast.error('No se pudieron cargar los motivos de ajuste.'),
    });
    this.varianteEnSalida.set(variante);
  }

  protected salidaRegistrada(): void {
    const variante = this.varianteEnSalida();
    this.varianteEnSalida.set(null);
    this.cargarProducto();
    if (variante) this.seleccionarVariante(variante.id);
  }

  protected imprimirEtiquetasCompra(): void {
    void this.router.navigate(['/inventario/etiquetas'], { state: { etiquetasCompra: this.etiquetasCompra() } });
  }

  onGuardarCompra(valor: CompraFormValue): void {
    const variante = this.varianteEnCompra();
    if (!variante) {
      return;
    }

    const payload: CompraFormPayload = {
      proveedor_id: valor.proveedor_id,
      numero_comprobante: valor.numero_comprobante,
      items: [
        {
          variante_id: variante.id,
          cantidad: valor.cantidad,
          precio_compra: valor.precio_compra,
          ...(valor.lote_codigo ? { lote_codigo: valor.lote_codigo } : {}),
          ...(valor.fecha_caducidad ? { fecha_caducidad: valor.fecha_caducidad } : {}),
        },
      ],
    };

    this.registrandoCompra.set(true);

    this.intentoCompra.ejecutar(payload, (llave) => this.compraService.registrar(payload, llave)).subscribe({
      next: () => {
        this.registrandoCompra.set(false);
        this.mostrarFormularioCompra.set(false);
        this.toast.success('Compra registrada.');
        const producto = this.producto();
        if (producto) this.etiquetasCompra.set([etiquetasDeCompra(producto, variante, valor.cantidad)]);
        // Refresca stock (Variantes) y kardex (pestaña Kardex) de la misma
        // variante -- cargarProducto() solo re-selecciona una variante
        // automaticamente si NINGUNA estaba seleccionada todavia.
        this.cargarProducto();
        this.seleccionarVariante(variante.id);
      },
      error: (error: HttpErrorResponse) => {
        this.registrandoCompra.set(false);

        if (error.status === 422 && error.error?.errors) {
          this.formularioCompra?.setServerErrors(
            this.remapearErroresDeItems(error.error.errors),
          );
        } else {
          this.toast.error(leerErrorNegocio(error)?.mensaje || 'No se pudo registrar la compra.');
        }
      },
    });
  }

  /** `items.0.cantidad` (validacion del backend) -> `cantidad` (nombre del campo en el form). */
  private remapearErroresDeItems(
    errores: Record<string, string | string[]>,
  ): Record<string, string | string[]> {
    const remapeado: Record<string, string | string[]> = {};

    for (const [clave, mensaje] of Object.entries(errores)) {
      const claveLimpia = clave.replace(/^items\.\d+\./, '');
      remapeado[claveLimpia] = mensaje;
    }

    return remapeado;
  }

  abrirModalProveedor(): void {
    this.mostrarFormularioProveedor.set(true);
  }

  cerrarModalProveedor(): void {
    this.mostrarFormularioProveedor.set(false);
  }

  onGuardarProveedor(payload: ProveedorFormPayload): void {
    this.guardandoProveedor.set(true);

    this.compraService.crearProveedor(payload).subscribe({
      next: (proveedor) => {
        this.guardandoProveedor.set(false);
        this.mostrarFormularioProveedor.set(false);
        this.toast.success('Proveedor creado.');
        this.proveedores.update((actuales) => [...actuales, proveedor]);
      },
      error: (error: HttpErrorResponse) => {
        this.guardandoProveedor.set(false);

        if (error.status === 422 && error.error?.errors) {
          this.formularioProveedor?.setServerErrors(error.error.errors);
        } else {
          this.toast.error('No se pudo crear el proveedor.');
        }
      },
    });
  }

  private crearProducto(payload: ProductoFormPayload): void {
    this.guardando.set(true);

    this.productoService.crear(payload).subscribe({
      next: (producto) => {
        this.guardando.set(false);
        this.toast.success('Producto creado.');
        this.router.navigate(['/inventario/productos', producto.id]);
      },
      error: (error: HttpErrorResponse) => {
        this.guardando.set(false);

        if (error.status === 422 && error.error?.errors) {
          this.formularioProducto?.setServerErrors(error.error.errors);
        } else {
          this.toast.error('No se pudo crear el producto.');
        }
      },
    });
  }
}
