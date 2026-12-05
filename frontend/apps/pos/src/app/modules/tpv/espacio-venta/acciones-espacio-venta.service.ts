import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { LineaProductoEnCarrito } from '../lineas-producto/lineas-producto.types';

/**
 * Puente entre la barra de acciones del espacio de venta (fuera del
 * router-outlet) y la pantalla de venta. Solo publica gestos que ya existen
 * hoy; las herramientas que aun no funcionan no se muestran (UI-21).
 */
@Injectable({ providedIn: 'root' })
export class AccionesEspacioVentaService {
  readonly buscar$ = new Subject<void>();
  readonly cobrar$ = new Subject<void>();
  readonly cancelarLinea$ = new Subject<void>();
  readonly cancelarVenta$ = new Subject<void>();
  readonly agregarLinea$ = new Subject<LineaProductoEnCarrito>();

  buscar(): void {
    this.buscar$.next();
  }

  cobrar(): void {
    this.cobrar$.next();
  }

  cancelarLinea(): void {
    this.cancelarLinea$.next();
  }

  cancelarVenta(): void {
    this.cancelarVenta$.next();
  }

  agregarLinea(linea: LineaProductoEnCarrito): void {
    this.agregarLinea$.next(linea);
  }
}
