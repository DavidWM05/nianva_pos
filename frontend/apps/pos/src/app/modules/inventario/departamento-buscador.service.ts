import { Injectable, inject } from '@angular/core';
import { BuscadorEntidad, EntidadBuscable } from '@nianva/ui-shared';
import { Observable, map } from 'rxjs';

import { ProductoService } from '@nianva/domain-inventario';

/** Adapta el catalogo simple de departamentos al contrato BuscadorEntidad. */
@Injectable({ providedIn: 'root' })
export class DepartamentoBuscadorService extends BuscadorEntidad<EntidadBuscable> {
  private readonly productoService = inject(ProductoService);

  buscar(): Observable<EntidadBuscable[]> {
    return this.productoService.departamentos();
  }

  obtener(id: number): Observable<EntidadBuscable> {
    return this.productoService
      .departamentos()
      .pipe(map((departamentos) => departamentos.find((departamento) => departamento.id === id) ?? { id, nombre: `Departamento #${id}` }));
  }
}
