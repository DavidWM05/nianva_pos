import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, ViewChild, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import type { PresentacionCatalogo } from '../catalogo-venta/catalogo-venta.component';
import { ALMACEN_LINEAS_VENTA, LineasVentaAlmacen } from './lineas-venta-almacen';
import { BuscadorLineaProductoComponent } from './buscador-linea-producto.component';
import { EditorLineasProductoComponent } from './editor-lineas-producto.component';
import { LineaProductoEnCarrito, LineasProductoCambio } from './lineas-producto.types';

export type { LineaProductoEnCarrito, LineasProductoCambio } from './lineas-producto.types';

/**
 * Carrito de lineas producto/variante + cotizacion, extraido de
 * VentaComponent (TPV) para reutilizarlo tal cual en la creacion de un
 * apartado (mismo flujo: buscar producto -> variante -> cantidad ->
 * agregar, precio siempre resuelto por VentaService.cotizar(), nunca
 * calculado aqui). Vive en el modulo Tpv (no en ui-shared) porque conoce
 * conceptos de dominio especificos (cotizar, EntidadSelectorComponent en
 * modo cascada producto/variante) -- Apartados puede importarlo porque
 * ya depende de Tpv en el backend (ApartadoService inyecta VentaService),
 * misma direccion de dependencia permitida en el frontend.
 *
 * No incluye cupon ni pago -- eso es especifico de la venta de TPV (ver
 * VentaComponent) y no aplica a la creacion de un apartado.
 *
 * Correccion H5-1: busqueda y edicion quedaron en piezas propias
 * (BuscadorLineaProductoComponent y EditorLineasProductoComponent). Esta
 * fachada conserva los inputs, outputs y metodos que ya usaban sus
 * consumidores.
 */
@Component({
  selector: 'nucleo-lineas-producto',
  standalone: true,
  imports: [BuscadorLineaProductoComponent, EditorLineasProductoComponent],
  templateUrl: './lineas-producto.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [LineasVentaAlmacen],
})
export class LineasProductoComponent implements OnChanges {
  @Input() catalogo: PresentacionCatalogo | undefined;
  @Input() presentacionesHabilitadas = false;
  @Input() mostrarEditor = true;
  /** DAT-08: ulid del cliente. */
  @Input() clienteId: string | null = null;
  @Input() listaPrecioId: number | null = null;

  @Output() cambio = new EventEmitter<LineasProductoCambio>();

  @ViewChild(BuscadorLineaProductoComponent)
  private buscadorRef!: BuscadorLineaProductoComponent;

  private readonly almacenCompartido = inject(ALMACEN_LINEAS_VENTA, { optional: true });
  protected readonly almacen = this.almacenCompartido ?? inject(LineasVentaAlmacen);

  constructor() {
    this.almacen.cambios.pipe(takeUntilDestroyed()).subscribe(() => this.emitirCambio());
  }

  ngOnChanges(): void {
    this.almacen.establecerContexto(this.clienteId, this.listaPrecioId);
  }

  protected onAgregada(linea: LineaProductoEnCarrito): void {
    this.almacen.establecerContexto(this.clienteId, this.listaPrecioId);
    this.almacen.agregarLinea(linea);
  }

  protected onCantidad(evento: { indice: number; cantidad: number }): void {
    this.almacen.establecerContexto(this.clienteId, this.listaPrecioId);
    this.almacen.cambiarCantidad(evento.indice, evento.cantidad);
  }

  protected onQuitar(indice: number): void {
    this.almacen.establecerContexto(this.clienteId, this.listaPrecioId);
    this.almacen.quitarLinea(indice);
  }

  protected get lineas() {
    return this.almacen.lineas;
  }

  protected get subtotal() {
    return this.almacen.subtotal;
  }

  protected get cantidadNueva() {
    return this.buscadorRef.cantidadNueva;
  }

  protected get presentacionSeleccionada() {
    return this.buscadorRef.presentacionSeleccionada;
  }

  protected get productoSeleccionadoId() {
    return this.buscadorRef.productoSeleccionadoId;
  }

  protected get productoSeleccionadoNombre() {
    return this.buscadorRef.productoSeleccionadoNombre;
  }

  protected get variantesDelProductoSeleccionado() {
    return this.buscadorRef.variantesDelProductoSeleccionado;
  }

  protected get stockVarianteSeleccionada() {
    return this.buscadorRef.stockVarianteSeleccionada;
  }

  protected get cantidadExcedeStock() {
    return this.buscadorRef.cantidadExcedeStock;
  }

  protected get varianteSeleccionadaId() {
    return this.buscadorRef.varianteSeleccionadaId;
  }

  elegirDelCatalogo(id: number): void {
    this.buscadorRef.elegirDelCatalogo(id);
  }

  onProductoSeleccionado(id: number | null): void {
    this.buscadorRef.onProductoSeleccionado(id);
  }

  onVarianteSeleccionada(id: number | null): void {
    this.buscadorRef.onVarianteSeleccionada(id);
  }

  agregarLinea(): void {
    this.buscadorRef.agregarLinea();
  }

  /** Foco en el buscador de producto -- delega el atajo F2 del POS (ver VentaComponent). */
  /** D4: alta rápida de lo buscado en el catálogo; la línea entra al carrito al guardar. */
  altaRapida(nombre: string): void {
    this.buscadorRef.darDeAlta({ nombre });
  }

  focusBuscador(): void {
    this.buscadorRef.focus();
  }

  /**
   * Descarta la seleccion producto/variante/cantidad en curso (todavia no
   * agregada al carrito con "Agregar línea") -- delega el atajo ESC del
   * POS. No toca lineas ya agregadas: cancelar la captura en curso es el
   * gesto esperado ("me equivoqué al escanear, vuelvo a intentar"), borrar
   * una linea ya confirmada es una accion mas destructiva que merece su
   * propio boton explicito (quitarLinea), no una tecla global.
   */
  cancelarLineaEnCurso(): void {
    this.buscadorRef.cancelar();
  }

  escanearCodigo(codigo: string): void {
    this.buscadorRef.escanearCodigo(codigo);
  }

  cambiarCantidad(indice: number, cantidad: number): void {
    this.almacen.establecerContexto(this.clienteId, this.listaPrecioId);
    this.almacen.cambiarCantidad(indice, cantidad);
  }

  quitarLinea(indice: number): void {
    this.almacen.establecerContexto(this.clienteId, this.listaPrecioId);
    this.almacen.quitarLinea(indice);
  }

  /** Limpia el carrito -- lo llama el padre (via ViewChild) tras registrar con exito. */
  reiniciar(): void {
    this.almacen.reiniciar();
  }

  private emitirCambio(): void {
    this.cambio.emit({
      items: this.almacen.itemsActuales(),
      subtotal: this.almacen.subtotal(),
    });
  }
}
