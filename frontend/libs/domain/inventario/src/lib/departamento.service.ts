import { RespuestaDe, CuerpoDe } from '@nianva/api-contrato';
import { ConsultaPagina, urlApi } from '@nianva/core-http';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import {
  Departamento,
  DepartamentosPagina,
  DepartamentosPermisos,
} from './departamento.types';

export interface DepartamentoFormPayload {
  nombre: string;
  descripcion?: string | null;
}

/** Filtros que acepta DepartamentoController::index() ademas de `q`, paginacion y orden. */
export interface FiltrosDepartamentos {
  filtro_activo?: string;
}

export interface ConsultaDepartamentos extends ConsultaPagina {
  filtros?: FiltrosDepartamentos;
}

/** Mismo contrato que CategoriaService -- ver el reporte de Fase C. */
@Injectable({ providedIn: 'root' })
export class DepartamentoService {
  private readonly http = inject(HttpClient);

  listar(
    evento: ConsultaDepartamentos,
    busqueda: string,
  ): Observable<DepartamentosPagina> {
    const rows = evento.rows || 25;
    const page = Math.floor(evento.first / rows) + 1;

    let params = new HttpParams().set('page', page).set('rows', rows);
    if (evento.sortField) {
      params = params
        .set('sort_field', evento.sortField)
        .set('sort_order', evento.sortOrder === -1 ? 'desc' : 'asc');
    }
    if (busqueda.trim()) {
      params = params.set('q', busqueda.trim());
    }

    for (const [clave, valor] of Object.entries(evento.filtros ?? {})) {
      if (valor === null || valor === undefined) continue;
      params = params.set(clave, String(valor));
    }

    return this.http
      .get<RespuestaDe<'/departamentos', 'get'>>(urlApi(`/departamentos`), {
        params,
      })
      .pipe(
        map((r) => {
          if (!('meta' in r))
            throw new Error('El listado requiere la respuesta paginada.');
          const meta = r.meta as {
            total: number;
            filtros_aplicados?: Record<string, unknown>;
            permisos: DepartamentosPermisos;
          };
          return {
            data: r.data,
            total: meta.total,
            filtrosAplicados: meta.filtros_aplicados,
            permisos: meta.permisos,
          };
        }),
      );
  }

  obtener(id: number): Observable<{
    departamento: Departamento;
    permisos: DepartamentosPermisos;
  }> {
    return this.http
      .get<RespuestaDe<'/departamentos/{departamento}', 'get'>>(
        urlApi(`/departamentos/${id}`),
      )
      .pipe(
        map((r) => ({
          departamento: r.data,
          permisos: r.meta.permisos,
        })),
      );
  }

  crear(payload: DepartamentoFormPayload): Observable<Departamento> {
    const cuerpo: CuerpoDe<'/departamentos', 'post'> = payload;
    return this.http
      .post<RespuestaDe<'/departamentos', 'post'>>(
        urlApi(`/departamentos`),
        cuerpo,
      )
      .pipe(map((r) => r.data));
  }

  actualizar(
    id: number,
    payload: DepartamentoFormPayload,
  ): Observable<Departamento> {
    const cuerpo: CuerpoDe<'/departamentos/{departamento}', 'put'> = payload;
    return this.http
      .put<RespuestaDe<'/departamentos/{departamento}', 'put'>>(
        urlApi(`/departamentos/${id}`),
        cuerpo,
      )
      .pipe(map((r) => r.data));
  }

  desactivar(id: number): Observable<Departamento> {
    return this.http
      .patch<RespuestaDe<'/departamentos/{departamento}/desactivar', 'patch'>>(
        urlApi(`/departamentos/${id}/desactivar`),
        {},
      )
      .pipe(map((r) => r.data));
  }
}
