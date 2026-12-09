import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { CuerpoDe, RespuestaDe } from '@nianva/api-contrato';
import { urlApi } from '@nianva/core-http';
import { map } from 'rxjs';

import { GastoCategoria } from './gasto-categoria.types';

export interface FiltrosGastoCategoriaListado {
  q?: string;
  filtro_activo?: string;
}

/** Listado de gasto-categorias con el contrato de API-06 (page, rows, sort_field, sort_order, q). */
@Injectable({ providedIn: 'root' })
export class GastoCategoriaListadoService {
  private readonly http = inject(HttpClient);

  listar(consulta: {
    page: number;
    rows: number;
    sortField: string | null;
    sortOrder: 'asc' | 'desc' | null;
    filtros?: FiltrosGastoCategoriaListado;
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
      .get<RespuestaDe<'/gastos/categorias', 'get'>>(urlApi('/gastos/categorias'), { params })
      .pipe(map((respuesta) => {
        if (!('meta' in respuesta) || typeof respuesta.meta.rows !== 'number') {
          throw new Error('El listado requiere la respuesta paginada.');
        }
        return {
          data: respuesta.data as GastoCategoria[],
          meta: { ...respuesta.meta, rows: respuesta.meta.rows },
          filtrosAplicados: respuesta.meta.filtros_aplicados,
        };
      }));
  }

  guardar(id: number | null, datos: CuerpoDe<'/gastos/categorias', 'post'>) {
    const url = urlApi('/gastos/categorias');
    const operacion = id === null
      ? this.http.post<RespuestaDe<'/gastos/categorias', 'post'>>(url, datos)
      : this.http.put<RespuestaDe<'/gastos/categorias/{categoria}', 'put'>>(url + '/' + id, datos);
    return operacion.pipe(map(({ data }) => data));
  }

}
