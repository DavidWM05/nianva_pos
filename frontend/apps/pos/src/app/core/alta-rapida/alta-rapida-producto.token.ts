import { InjectionToken } from '@angular/core';
import type { ProductoRapidoResource } from '@nianva/api-contrato';
import type { Observable } from 'rxjs';

/** D4: datos con que se abre el alta rápida; lo escaneado o buscado se prellena. */
export interface SolicitudAltaRapida {
  codigo?: string;
  nombre?: string;
  /** El TPV pide la existencia en tienda (D17); la compra no, porque la compra misma la da. */
  conExistencia: boolean;
}

export type ProductoRapidoCreado = ProductoRapidoResource;

/**
 * D4: contrato del alta rápida de producto (D15). El modal vive en Inventario; el TPV lo abre por
 * este token, sin importar el servicio concreto de otro módulo. La compra lo usará cuando tenga
 * captura por líneas (hoy registra una variante ya elegida desde su detalle).
 */
export interface AltaRapidaProducto {
  /** Hay concesión de catálogo e `inventario.crear`. */
  disponible(): boolean;
  /** Abre el modal y emite el producto creado, o null si se cancela. */
  abrir(solicitud: SolicitudAltaRapida): Observable<ProductoRapidoCreado | null>;
}

export const ALTA_RAPIDA_PRODUCTO = new InjectionToken<AltaRapidaProducto>('ALTA_RAPIDA_PRODUCTO');
