import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { CuerpoDe, RespuestaDe } from '@nianva/api-contrato';
import { opcionesIdempotencia, urlApi } from '@nianva/core-http';
import { map } from 'rxjs';

import { CorteCaja } from './corte-caja.types';

export interface FiltrosCorteCajaListado {
  q?: string;
  filtro_estado?: string;
  filtro_con_diferencia?: string;
  filtro_por_conciliar?: string;
  filtro_sucursal_id?: string;
  filtro_usuario_id?: string;
  filtro_terminal_id?: string;
  filtro_fecha_operativa_desde?: string;
  filtro_fecha_operativa_hasta?: string;
}

/** Listado de cortes con el contrato de API-06 (page, rows, sort_field, sort_order, q). */
@Injectable({ providedIn: 'root' })
export class CorteCajaListadoService {
  private readonly http = inject(HttpClient);

  listar(consulta: {
    page: number;
    rows: number;
    sortField: string | null;
    sortOrder: 'asc' | 'desc' | null;
    filtros?: FiltrosCorteCajaListado;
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
      .get<RespuestaDe<'/caja/cortes', 'get'>>(urlApi('/caja/cortes'), { params })
      .pipe(map((respuesta) => {
        if (!('meta' in respuesta) || typeof respuesta.meta.rows !== 'number') {
          throw new Error('El listado requiere la respuesta paginada.');
        }
        return {
          data: respuesta.data as CorteCaja[],
          meta: { ...respuesta.meta, rows: respuesta.meta.rows },
          filtrosAplicados: respuesta.meta.filtros_aplicados,
        };
      }));
  }

  obtener(id: string) {
    return this.http.get<RespuestaDe<'/caja/cortes/{corte}', 'get'>>(urlApi('/caja/cortes/' + id)).pipe(map(({ data }) => data));
  }

  conciliar(id: string, datos: CuerpoDe<'/caja/cortes/{corte}/conciliar', 'post'>, llave: string) {
    return this.http.post<RespuestaDe<'/caja/cortes/{corte}/conciliar', 'post'>>(
      urlApi('/caja/cortes/' + id + '/conciliar'), datos, opcionesIdempotencia(llave),
    ).pipe(map(({ data }) => data));
  }

  revisar(id: string, nota: string, llave: string) {
    return this.http.post<RespuestaDe<'/caja/cortes/{corte}/revisar', 'post'>>(
      urlApi('/caja/cortes/' + id + '/revisar'), { nota }, opcionesIdempotencia(llave),
    ).pipe(map(({ data }) => data));
  }
}
