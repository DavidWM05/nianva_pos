import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { CuerpoDe, RespuestaDe } from '@nianva/api-contrato';
import { opcionesIdempotencia, urlApi } from '@nianva/core-http';
import { map } from 'rxjs';

export interface FiltrosLoteInventarioListado {
  q?: string;
  filtro_sucursal_id?: string;
  filtro_producto_id?: string;
  filtro_variante_id?: string;
  filtro_por_caducar?: string;
  filtro_caducados?: string;
  filtro_incluir_agotados?: string;
}

/** Listado de lotes con el contrato de API-06 (page, rows, sort_field, sort_order, q). */
@Injectable({ providedIn: 'root' })
export class LoteInventarioListadoService {
  private readonly http = inject(HttpClient);

  registrarSalida(cuerpo: CuerpoDe<'/inventario/movimientos', 'post'>, llave: string) {
    return this.http.post<RespuestaDe<'/inventario/movimientos', 'post'>>(
      urlApi('/inventario/movimientos'), cuerpo, opcionesIdempotencia(llave),
    );
  }

  listar(consulta: {
    page: number;
    rows: number;
    sortField: string | null;
    sortOrder: 'asc' | 'desc' | null;
    filtros?: FiltrosLoteInventarioListado;
  }) {
    const { page, rows, sortField, sortOrder, filtros } = consulta;
    let params = new HttpParams()
      .set('page', Math.max(1, page))
      .set('rows', Math.max(1, Math.min(100, rows)));

    if (sortField && sortOrder) {
      params = params.set('sort_field', sortField).set('sort_order', sortOrder);
    }
    // El parámetro vacío solicita Todos y evita el filtro por defecto del backend.
    for (const [clave, valor] of Object.entries(filtros ?? {})) {
      const texto = valor?.trim();
      if (texto !== undefined && texto !== '') {
        params = params.set(clave, texto);
      }
    }

    return this.http
      .get<RespuestaDe<'/inventario/lotes', 'get'>>(urlApi('/inventario/lotes'), { params })
      .pipe(map((respuesta) => {
        if (!('meta' in respuesta) || typeof respuesta.meta.rows !== 'number') {
          throw new Error('El listado requiere la respuesta paginada.');
        }
        return {
          data: respuesta.data,
          meta: { ...respuesta.meta, rows: respuesta.meta.rows },
          filtrosAplicados: respuesta.meta.filtros_aplicados,
        };
      }));
  }
}
