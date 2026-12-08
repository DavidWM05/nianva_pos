import { Injectable, inject, signal } from '@angular/core';
import { SesionActualService } from '@nianva/domain-sesion';
import { Observable } from 'rxjs';

import type { AltaRapidaProducto, ProductoRapidoCreado, SolicitudAltaRapida } from '../../../core/alta-rapida/alta-rapida-producto.token';

/** La solicitud que el modal muestra y cómo contestarla: el producto, o null si se cancela. */
export interface PeticionAltaRapida {
  solicitud: SolicitudAltaRapida;
  resolver: (producto: ProductoRapidoCreado | null) => void;
}

/**
 * D4: implementación de ALTA_RAPIDA_PRODUCTO. Como la autorización de supervisor, el modal
 * (AltaRapidaProductoComponent) se monta una vez en la raíz y atiende la petición pendiente.
 */
@Injectable({ providedIn: 'root' })
export class AltaRapidaProductoService implements AltaRapidaProducto {
  private readonly sesion = inject(SesionActualService);
  readonly pendiente = signal<PeticionAltaRapida | null>(null);

  disponible(): boolean {
    return this.sesion.visible('inventario.crear', undefined, 'catalogo') && !this.sesion.soloLectura();
  }

  abrir(solicitud: SolicitudAltaRapida): Observable<ProductoRapidoCreado | null> {
    return new Observable<ProductoRapidoCreado | null>((suscriptor) => {
      const peticion: PeticionAltaRapida = {
        solicitud,
        resolver: (producto) => {
          this.pendiente.set(null);
          suscriptor.next(producto);
          suscriptor.complete();
        },
      };
      this.pendiente.set(peticion);

      return () => {
        if (this.pendiente() === peticion) this.pendiente.set(null);
      };
    });
  }
}
