import { InjectionToken, Injectable, inject, signal } from '@angular/core';
import { Subject } from 'rxjs';
import { VentaItemPayload, VentaService } from '@nianva/domain-tpv';

import { aCentavos } from '@nianva/ui-format';
import { esErrorNegocio, mensajeError } from '@nianva/ui-shared';
import { LineaProductoEnCarrito } from './lineas-producto.types';

export type EstadoCotizacion = 'vacia' | 'cotizando' | 'vigente' | 'cambio_precio' | 'existencia_insuficiente' | 'error';

export const ALMACEN_LINEAS_VENTA = new InjectionToken<LineasVentaAlmacen>('ALMACEN_LINEAS_VENTA');

/**
 * Estado y cotizacion de las lineas de una venta. LineasProductoComponent lo
 * provee para TPV/Apartados/Devoluciones; el espacio de venta usa
 * VentaEnCursoService, que extiende este almacen para conservar la venta al
 * navegar.
 */
@Injectable()
export class LineasVentaAlmacen {
  private readonly ventaService = inject(VentaService);
  private versionCotizacion = 0;
  private contextoClienteId: string | null = null;
  private contextoListaPrecioId: number | null = null;

  readonly cambios = new Subject<void>();
  readonly lineas = signal<LineaProductoEnCarrito[]>([]);
  readonly subtotal = signal(0);
  readonly impuestoCotizado = signal(0);
  readonly cotizando = signal(false);
  readonly estadoCotizacion = signal<EstadoCotizacion>('vacia');
  readonly errorCotizacion = signal<string | null>(null);
  readonly descuentosDeLineas = signal(0);
  readonly avisoRecotizacion = signal<string | null>(null);

  establecerContexto(clienteId: string | null, listaPrecioId: number | null): void {
    if (this.contextoClienteId === clienteId && this.contextoListaPrecioId === listaPrecioId) return;

    this.contextoClienteId = clienteId;
    this.contextoListaPrecioId = listaPrecioId;
    if (this.lineas().length > 0) {
      this.avisoRecotizacion.set('Se recotizó la venta con el cliente o la lista actuales. Revisa el total antes de cobrar.');
      this.recotizar(true);
    }
  }

  agregarLinea(linea: LineaProductoEnCarrito): void {
    this.lineas.update((actuales) => [...actuales, linea]);
    this.recotizar();
  }

  quitarLinea(indice: number): void {
    this.lineas.update((actuales) => actuales.filter((_, i) => i !== indice));
    this.recotizar();
  }

  cambiarCantidad(indice: number, cantidad: number): void {
    if (cantidad <= 0) return;

    this.lineas.update((actuales) =>
      actuales.map((linea, i) => {
        if (i !== indice) return linea;
        const cantidadValida =
          linea.stockDisponible !== undefined ? Math.min(cantidad, linea.stockDisponible) : cantidad;

        return { ...linea, cantidad: cantidadValida };
      }),
    );
    this.recotizar();
  }

  reiniciar(): void {
    this.versionCotizacion++;
    this.estadoCotizacion.set('vacia');
    this.errorCotizacion.set(null);
    this.descuentosDeLineas.set(0);
    this.cotizando.set(false);
    this.lineas.set([]);
    this.subtotal.set(0);
    this.impuestoCotizado.set(0);
    this.cambios.next();
  }

  recotizar(cambioContexto = false): void {
    const ultimoEstado = this.estadoCotizacion();
    const subtotalAnterior = this.subtotal();
    this.errorCotizacion.set(null);
    const version = ++this.versionCotizacion;
    const items = this.itemsActuales();

    if (items.length === 0) {
      this.estadoCotizacion.set('vacia');
      this.descuentosDeLineas.set(0);
      this.subtotal.set(0);
      this.impuestoCotizado.set(0);
      this.cotizando.set(false);
      this.cambios.next();

      return;
    }

    this.estadoCotizacion.set('cotizando');
    this.cotizando.set(true);
    const peticion =
      this.contextoClienteId === null && this.contextoListaPrecioId === null
        ? this.ventaService.cotizar(items)
        : this.ventaService.cotizar(items, {
            cliente_id: this.contextoClienteId,
            lista_precio_id: this.contextoListaPrecioId,
          });
    peticion.subscribe({
      next: (cotizacion) => {
        if (version !== this.versionCotizacion) return;
        this.lineas.update((actuales) =>
          actuales.map((linea, i) => ({
            ...linea,
            precio_unitario: cotizacion.items[i]?.precio_unitario,
            mayoreo_desde: cotizacion.items[i]?.mayoreo_desde,
            descuento_aplicado: cotizacion.items[i]?.descuento_aplicado,
            subtotal: cotizacion.items[i]?.subtotal,
          })),
        );
        const subtotal = aCentavos(cotizacion.subtotal) / 100;
        const descuentos = cotizacion.items.reduce((total, linea) => total + aCentavos(linea.descuento_aplicado), 0);
        this.descuentosDeLineas.set(descuentos / 100);
        this.subtotal.set(subtotal);
        this.impuestoCotizado.set(aCentavos(cotizacion.impuesto ?? 0) / 100);
        const teniaCotizacion = ultimoEstado === 'vigente' || ultimoEstado === 'cambio_precio';
        this.estadoCotizacion.set(cambioContexto && teniaCotizacion && subtotal !== subtotalAnterior ? 'cambio_precio' : 'vigente');
        this.cotizando.set(false);
        this.cambios.next();
      },
      error: (error: unknown) => {
        if (version !== this.versionCotizacion) return;
        this.cotizando.set(false);
        this.errorCotizacion.set(mensajeError(error, 'No se pudo cotizar el carrito.'));
        this.estadoCotizacion.set(esErrorNegocio(error, 'stock_insuficiente') ? 'existencia_insuficiente' : 'error');
      },
    });
  }

  itemsActuales(): VentaItemPayload[] {
    return this.lineas().map((linea) => ({
      variante_id: linea.variante_id,
      ...(linea.presentacion_id === undefined ? {} : { presentacion_id: linea.presentacion_id }),
      cantidad: linea.cantidad,
    }));
  }
}
