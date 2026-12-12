import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output, ViewChild, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { EntidadSelectorComponent, ToastService, mensajeError } from '@nianva/ui-shared';
import { CampoComponent } from '@nianva/ui-forms';
import { CantidadPipe, maximoEnPresentaciones } from '@nianva/ui-format';
import { forkJoin, map, of, switchMap } from 'rxjs';
import { VentaService } from '@nianva/domain-tpv';

import { HttpErrorResponse } from '@angular/common/http';

import { ALTA_RAPIDA_PRODUCTO, ProductoRapidoCreado, SolicitudAltaRapida } from '../../../core/alta-rapida/alta-rapida-producto.token';
import { BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../core/buscadores-entidad.tokens';
import { SelectorPresentacionComponent } from '../selector-presentacion/selector-presentacion.component';
import { BUSCADOR_PRESENTACION, PresentacionBuscable, VarianteDeProductoBuscable } from '../../../core/buscadores-entidad.tokens';
import type { PresentacionCatalogo } from '../catalogo-venta/catalogo-venta.component';
import { LineaProductoEnCarrito } from './lineas-producto.types';

/**
 * Busqueda y captura de una linea (buscador, codigo de barras, variante y
 * cantidad). H5-3 la convertira en el catalogo; aqui no conoce el carrito.
 */
@Component({
  selector: 'nucleo-buscador-linea-producto',
  standalone: true,
  imports: [FormsModule, SelectorPresentacionComponent, EntidadSelectorComponent, MatButton, CampoComponent, CantidadPipe],
  templateUrl: './buscador-linea-producto.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BuscadorLineaProductoComponent {
  readonly catalogo = input<PresentacionCatalogo>();
  @Input() presentacionesHabilitadas = false;
  @Output() agregada = new EventEmitter<LineaProductoEnCarrito>();

  private readonly toast = inject(ToastService);
  private readonly buscadorPresentacion = inject(BUSCADOR_PRESENTACION, { optional: true });
  private seleccionVigente = 0;
  private readonly ventaService = inject(VentaService);
  private readonly altaRapida = inject(ALTA_RAPIDA_PRODUCTO, { optional: true });
  protected readonly buscadorProducto = inject(BUSCADOR_PRODUCTO);
  protected readonly buscadorVarianteDeProducto = inject(BUSCADOR_VARIANTE_DE_PRODUCTO);

  @ViewChild(EntidadSelectorComponent) private selectorProductoRef!: EntidadSelectorComponent;

  readonly productoSeleccionadoId = signal<number | null>(null);
  readonly productoSeleccionadoNombre = signal<string | null>(null);
  readonly varianteSeleccionadaId = signal<number | null>(null);
  readonly variantesDelProductoSeleccionado = signal<VarianteDeProductoBuscable[]>([]);
  readonly presentacionSeleccionada = signal<PresentacionBuscable | null>(null);
  readonly cantidadNueva = signal(1);

  protected readonly varianteActual = computed(() =>
    this.variantesDelProductoSeleccionado().find((variante) => variante.id === this.varianteSeleccionadaId()),
  );
  protected readonly atributosVisibles = computed(() => {
    const ids = new Set(this.catalogo()?.atributos_visibles ?? []);
    return (this.varianteActual()?.atributos ?? []).filter(({ atributo_id }) => ids.has(atributo_id));
  });

  /** null = variante sin seleccionar o el backend no reporto stock_actual (no bloquea). */
  readonly stockVarianteSeleccionada = computed<number | null>(() => {
    const id = this.varianteSeleccionadaId();
    if (id === null) return null;

    const base = this.variantesDelProductoSeleccionado().find((v) => v.id === id)?.stock_actual;
    return base === undefined ? null : maximoEnPresentaciones(base, this.presentacionSeleccionada()?.factor ?? '1.000');
  });

  readonly cantidadExcedeStock = computed(() => {
    const stock = this.stockVarianteSeleccionada();

    return stock !== null && this.cantidadNueva() > stock;
  });

  elegirDelCatalogo(id: number): void {
    const solicitud = ++this.seleccionVigente;
    forkJoin({
      producto: this.buscadorProducto.obtener(id),
      variantes: this.buscadorVarianteDeProducto.hijosDe(id),
    }).pipe(
      switchMap(({ producto, variantes }) => {
        if (variantes.length !== 1 || !this.buscadorPresentacion || !this.presentacionesHabilitadas) {
          return of({ producto, variantes, requierePresentacion: false });
        }
        return this.buscadorPresentacion.hijosDe(variantes[0].id).pipe(
          map((presentaciones) => ({ producto, variantes, requierePresentacion: presentaciones.length > 0 })),
        );
      }),
    ).subscribe({
      next: ({ producto, variantes, requierePresentacion }) => {
        if (solicitud !== this.seleccionVigente) return;
        this.selectorProductoRef?.limpiar();
        this.iniciarSeleccion(id);
        this.cantidadNueva.set(1);
        this.productoSeleccionadoNombre.set(producto.nombre);
        this.variantesDelProductoSeleccionado.set(variantes);
        if (variantes.length === 1) {
          this.varianteSeleccionadaId.set(variantes[0].id);
          if (!requierePresentacion && !this.cantidadExcedeStock()) this.agregarLinea();
        }
      },
      error: (error) => {
        if (solicitud === this.seleccionVigente) this.toast.error(mensajeError(error, 'No se pudo abrir el producto.'));
      },
    });
  }

  onProductoSeleccionado(id: number | null): void {
    const solicitud = ++this.seleccionVigente;
    this.iniciarSeleccion(id);
    if (id === null) return;

    this.buscadorProducto.obtener(id).subscribe((producto) => {
      if (solicitud === this.seleccionVigente) this.productoSeleccionadoNombre.set(producto.nombre);
    });
    this.buscadorVarianteDeProducto.hijosDe(id).subscribe((variantes) => {
      if (solicitud === this.seleccionVigente) this.variantesDelProductoSeleccionado.set(variantes);
    });
  }

  private iniciarSeleccion(id: number | null): void {
    this.productoSeleccionadoId.set(id);
    this.varianteSeleccionadaId.set(null);
    this.presentacionSeleccionada.set(null);
    this.variantesDelProductoSeleccionado.set([]);
    this.productoSeleccionadoNombre.set(null);
  }


  onVarianteSeleccionada(id: number | null): void {
    this.varianteSeleccionadaId.set(id);
    this.presentacionSeleccionada.set(null);
  }

  agregarLinea(): void {
    const varianteId = this.varianteSeleccionadaId();
    const cantidad = this.cantidadNueva();
    if (varianteId === null || cantidad <= 0 || this.cantidadExcedeStock()) return;

    const varianteElegida = this.variantesDelProductoSeleccionado().find((v) => v.id === varianteId);
    const presentacion = this.presentacionSeleccionada();
    const etiqueta = `${this.productoSeleccionadoNombre() ?? ''} (${varianteElegida?.nombre ?? ''})${presentacion ? ' - ' + presentacion.nombre : ''}`;

    this.agregada.emit({
      variante_id: varianteId,
      ...(presentacion ? { presentacion_id: presentacion.id } : {}),
      cantidad,
      etiqueta,
      stockDisponible: this.stockVarianteSeleccionada() ?? undefined,
    });
    // UI-17: la pantalla deja de mostrar el producto ya agregado y el foco vuelve a la busqueda,
    // listo para el siguiente producto o el escaner.
    this.limpiar();
    this.cantidadNueva.set(1);
    this.focus();
  }

  escanearCodigo(codigo: string): void {
    if (!this.presentacionesHabilitadas || !codigo.trim()) return;

    this.ventaService.resolverCodigo(codigo.trim()).subscribe({
      next: (dato) => {
        const disponible = dato.stock_actual === undefined ? undefined : maximoEnPresentaciones(dato.stock_actual, dato.factor);
        // D5 (D22): una etiqueta de báscula trae su cantidad (el peso); un código normal es 1.
        const cantidad = dato.cantidad === undefined ? 1 : Number(dato.cantidad);
        if (disponible !== undefined && disponible < cantidad) {
          this.toast.warn(dato.cantidad === undefined ? 'No hay stock suficiente para esta presentacion.' : 'No hay stock suficiente para el peso de la etiqueta.');

          return;
        }
        this.agregada.emit({
          variante_id: dato.variante_id,
          ...(dato.presentacion_id === null ? {} : { presentacion_id: dato.presentacion_id }),
          cantidad,
          etiqueta: dato.producto_nombre + (dato.presentacion_nombre ? ' - ' + dato.presentacion_nombre : ''),
          stockDisponible: disponible,
        });
      },
      error: (error) => {
        // D4 (D15): un código que no existe se ofrece para darlo de alta ahí mismo.
        if (error instanceof HttpErrorResponse && error.status === 404 && this.altaRapida?.disponible()) {
          this.darDeAlta({ codigo: codigo.trim() });

          return;
        }
        this.toast.error(mensajeError(error, 'No se encontro el codigo de barras.'));
      },
    });
  }

  /** D4: alta rápida con lo escaneado o buscado; al guardar, la línea entra al carrito (D17). */
  darDeAlta(datos: Omit<SolicitudAltaRapida, 'conExistencia'>): void {
    this.altaRapida?.abrir({ ...datos, conExistencia: true }).subscribe((producto) => {
      if (producto !== null) this.agregada.emit(this.lineaDe(producto));
    });
  }

  private lineaDe(producto: ProductoRapidoCreado): LineaProductoEnCarrito {
    return {
      variante_id: producto.variante_id,
      cantidad: 1,
      etiqueta: producto.nombre,
      // Un servicio no tiene tope; un inventariable sin existencia cargada queda en 0 y la venta lo rechaza.
      stockDisponible: producto.tipo === 'servicio' ? undefined : (producto.existencia === null ? 0 : Number(producto.existencia)),
    };
  }

  protected ajustarCantidad(paso: number): void {
    this.cantidadNueva.update((cantidad) => Math.max(1, cantidad + paso));
  }

  focus(): void {
    this.selectorProductoRef?.focus();
  }

  limpiar(): void {
    this.onProductoSeleccionado(null);
    this.selectorProductoRef?.limpiar();
  }

  /**
   * Descarta la seleccion producto/variante/cantidad en curso (todavia no
   * agregada al carrito con "Agregar línea") -- delega el atajo ESC del
   * POS. No toca lineas ya agregadas: cancelar la captura en curso es el
   * gesto esperado ("me equivoqué al escanear, vuelvo a intentar"), borrar
   * una linea ya confirmada es una accion mas destructiva que merece su
   * propio boton explicito (quitarLinea), no una tecla global.
   */
  cancelar(): void {
    // Sin esto el selector seguia mostrando el producto y la variante descartados, con "Agregar
    // línea" deshabilitado y sin explicacion.
    this.limpiar();
    this.cantidadNueva.set(1);
  }
}
