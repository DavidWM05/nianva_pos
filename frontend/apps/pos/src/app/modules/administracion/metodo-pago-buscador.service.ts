import { Injectable, inject } from '@angular/core';
import { BuscadorEntidad, EntidadBuscable } from '@nianva/ui-shared';
import { Observable, map } from 'rxjs';

import { MetodoPagoService } from '@nianva/domain-tpv';

/** Adapta el catalogo de metodos de pago al contrato BuscadorEntidad del filtro de Ventas. */
@Injectable({ providedIn: 'root' })
export class MetodoPagoBuscadorService extends BuscadorEntidad<EntidadBuscable> {
  private readonly metodoPagoService = inject(MetodoPagoService);

  buscar(): Observable<EntidadBuscable[]> {
    return this.metodoPagoService.listar().pipe(
      map((metodos) => metodos.map((metodo) => ({ id: metodo.id, nombre: metodo.nombre }))),
    );
  }

  obtener(id: number): Observable<EntidadBuscable> {
    return this.buscar().pipe(map((metodos) => metodos.find((metodo) => metodo.id === id) ?? { id, nombre: 'Método #' + id }));
  }
}
