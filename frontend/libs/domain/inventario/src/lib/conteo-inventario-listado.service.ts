import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { RespuestaDe } from '@nianva/api-contrato';
import { urlApi } from '@nianva/core-http';
import { map } from 'rxjs';

import { ConteoInventario } from './conteo-inventario.types';

export interface FiltrosConteoInventarioListado {
  q?: string;
  filtro_estado?: string;
  filtro_sucursal_id?: string;
  filtro_fecha_desde?: string;
  filtro_fecha_hasta?: string;
}

/** Listado de conteos con el contrato de API-06 (page, rows, sort_field, sort_order, q). */
@Injectable({ providedIn: 'root' })
export class ConteoInventarioListadoService {
  private readonly http = inject(HttpClient);

  listar(consulta: {
    page: number;
    rows: number;
    sortField: string | null;
    sortOrder: 'asc' | 'desc' | null;
    filtros?: FiltrosConteoInventarioListado;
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
      if (texto !== undefined && (texto !== '' || clave === 'filtro_estado')) {
        params = params.set(clave, texto);
      }
    }

    return this.http
      .get<RespuestaDe<'/inventario/conteos', 'get'>>(urlApi('/inventario/conteos'), { params })
      .pipe(map((respuesta) => {
        if (!('meta' in respuesta) || typeof respuesta.meta.rows !== 'number') {
          throw new Error('El listado requiere la respuesta paginada.');
        }
        return {
          data: respuesta.data as ConteoInventario[],
          meta: { ...respuesta.meta, rows: respuesta.meta.rows },
          filtrosAplicados: respuesta.meta.filtros_aplicados,
        };
      }));
  }
}
