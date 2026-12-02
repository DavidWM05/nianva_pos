import { RespuestaDe, CuerpoDe } from '@nianva/api-contrato';
import { ConsultaPagina, urlApi } from '@nianva/core-http';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import {
  Categoria,
  CategoriasPagina,
  CategoriasPermisos,
} from './categoria.types';

export interface CategoriaFormPayload {
  nombre: string;
  descripcion?: string | null;
}

/** Filtros que acepta CategoriaController::index() ademas de `q`, paginacion y orden. */
export interface FiltrosCategorias {
  filtro_activo?: string;
}

export interface ConsultaCategorias extends ConsultaPagina {
  filtros?: FiltrosCategorias;
}

/** Mismo contrato que ClienteService -- ver el reporte de CRM/Precios. */
@Injectable({ providedIn: 'root' })
export class CategoriaService {
  private readonly http = inject(HttpClient);

  listar(
    evento: ConsultaCategorias,
    busqueda: string,
  ): Observable<CategoriasPagina> {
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
      .get<RespuestaDe<'/categorias', 'get'>>(urlApi(`/categorias`), {
        params,
      })
      .pipe(
        map((r) => {
          if (!('meta' in r))
            throw new Error('El listado requiere la respuesta paginada.');
          const meta = r.meta as {
            total: number;
            filtros_aplicados?: Record<string, unknown>;
            permisos: CategoriasPermisos;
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

  obtener(
    id: number,
  ): Observable<{ categoria: Categoria; permisos: CategoriasPermisos }> {
    return this.http
      .get<RespuestaDe<'/categorias/{categoria}', 'get'>>(
        urlApi(`/categorias/${id}`),
      )
      .pipe(
        map((r) => ({
          categoria: r.data,
          permisos: r.meta.permisos,
        })),
      );
  }

  crear(payload: CategoriaFormPayload): Observable<Categoria> {
    const cuerpo: CuerpoDe<'/categorias', 'post'> = payload;
    return this.http
      .post<RespuestaDe<'/categorias', 'post'>>(urlApi(`/categorias`), cuerpo)
      .pipe(map((r) => r.data));
  }

  actualizar(id: number, payload: CategoriaFormPayload): Observable<Categoria> {
    const cuerpo: CuerpoDe<'/categorias/{categoria}', 'put'> = payload;
    return this.http
      .put<RespuestaDe<'/categorias/{categoria}', 'put'>>(
        urlApi(`/categorias/${id}`),
        cuerpo,
      )
      .pipe(map((r) => r.data));
  }

  desactivar(id: number): Observable<Categoria> {
    return this.http
      .patch<RespuestaDe<'/categorias/{categoria}/desactivar', 'patch'>>(
        urlApi(`/categorias/${id}/desactivar`),
        {},
      )
      .pipe(map((r) => r.data));
  }
}
