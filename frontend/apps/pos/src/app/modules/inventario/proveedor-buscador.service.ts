import { Injectable, inject } from '@angular/core';
import { BuscadorEntidad, EntidadBuscable } from '@nianva/ui-shared';
import { Observable, map } from 'rxjs';

import { CompraService } from '@nianva/domain-inventario';

/** Adapta el catalogo de proveedores al filtro de Cuentas por pagar. */
@Injectable({ providedIn: 'root' })
export class ProveedorBuscadorService extends BuscadorEntidad<EntidadBuscable> {
  private readonly compraService = inject(CompraService);

  buscar(texto: string): Observable<EntidadBuscable[]> {
    return this.compraService.proveedores(texto).pipe(
      map((proveedores) => proveedores.map((proveedor) => ({ id: proveedor.id, nombre: proveedor.razon_social }))),
    );
  }

  obtener(id: number): Observable<EntidadBuscable> {
    return this.buscar('').pipe(map((proveedores) => proveedores.find((proveedor) => proveedor.id === id) ?? { id, nombre: 'Proveedor #' + id }));
  }
}
