import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { RespuestaDe } from '@nianva/api-contrato';
import { urlApi } from '@nianva/core-http';
import { map } from 'rxjs';

import { MotivoAjuste } from './motivo-ajuste.types';

export interface FiltrosMotivoAjusteListado {
  q?: string;
  filtro_tipo?: string;
  filtro_activo?: string;
}

/** Listado de motivos-ajuste con el contrato de API-06 (page, rows, sort_field, sort_order, q). */
@Injectable({ providedIn: 'root' })
export class MotivoAjusteListadoService {
  private readonly http = inject(HttpClient);

  listar(consulta: {
    page: number;
    rows: number;
    sortField: string | null;
    sortOrder: 'asc' | 'desc' | null;
    filtros?: FiltrosMotivoAjusteListado;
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
      if (texto !== undefined && (texto !== '' || clave === 'filtro_activo')) {
        params = params.set(clave, texto);
      }
    }

    return this.http
      .get<RespuestaDe<'/inventario/motivos-ajuste', 'get'>>(urlApi('/inventario/motivos-ajuste'), { params })
      .pipe(map((respuesta) => {
        if (!('meta' in respuesta) || typeof respuesta.meta.rows !== 'number') {
          throw new Error('El listado requiere la respuesta paginada.');
        }
        return {
          data: respuesta.data as MotivoAjuste[],
          meta: { ...respuesta.meta, rows: respuesta.meta.rows },
          filtrosAplicados: respuesta.meta.filtros_aplicados,
        };
      }));
  }
}
