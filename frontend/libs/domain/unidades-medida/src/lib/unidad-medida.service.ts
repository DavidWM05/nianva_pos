import { HttpClient, HttpParams } from '@angular/common/http';
import type { RespuestaDe } from '@nianva/api-contrato';
import { ConsultaPagina, urlApi } from '@nianva/core-http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { TipoUnidadMedida, UnidadMedida, UnidadesMedidaPagina } from './unidad-medida.types';

export interface UnidadMedidaFormPayload {
  nombre: string;
  abreviatura: string;
  tipo: TipoUnidadMedida;
  activo?: boolean;
}

/** Filtros que acepta UnidadMedidaController::index() ademas de `q`, paginacion y orden. */
export interface FiltrosUnidadesMedida {
  filtro_activo?: string;
  filtro_tipo?: string;
}

export interface ConsultaUnidadesMedida extends ConsultaPagina {
  filtros?: FiltrosUnidadesMedida;
}

/**
 * UnidadMedidaController no sigue el contrato real de paginacion/meta.permisos
 * de Nucleo (ver el reporte de validacion del backend, pendiente de
 * alineacion) -- `index()` no pagina (UnidadMedidaService::listarActivas()
 * devuelve la coleccion completa) y ninguna respuesta trae `meta`. Tampoco
 * hay `GET /unidades-medida/{id}`: `obtener()` resuelve el registro
 * filtrando la lista completa ya cargada, no hay otra forma de pedirlo
 * suelto hoy. Ninguna ruta de este modulo exige permiso (`routes/api.php`
 * no le pone `permiso:` a ninguna de las 4) -- por eso no hay un tipo
 * `UnidadesMedidaPermisos` aqui, a diferencia de Categoria/Departamento.
 * Correccion (UI19-H6c3): index() ya pagina y devuelve meta; `listar()` sin
 * argumentos conserva el contrato de los selectores (lista plana) y la
 * pantalla usa `listar(evento, busqueda)` para paginar y filtrar.
 */
@Injectable({ providedIn: 'root' })
export class UnidadMedidaService {
  private readonly http = inject(HttpClient);

  /** Lista plana para selectores (mismo contrato historico: solo activas). */
  listar(): Observable<UnidadMedida[]>;
  /** Pagina del listado administrable, con los filtros del catalogo. */
  listar(evento: ConsultaUnidadesMedida, busqueda: string): Observable<UnidadesMedidaPagina>;
  listar(
    evento?: ConsultaUnidadesMedida,
    busqueda = '',
  ): Observable<UnidadMedida[] | UnidadesMedidaPagina> {
    if (evento === undefined) {
      return this.http
        .get<RespuestaDe<'/unidades-medida', 'get'>>(urlApi(`/unidades-medida`), {
          params: new HttpParams().set('rows', 100).set('filtro_activo', 1),
        })
        .pipe(map((r) => r.data));
    }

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
      .get<RespuestaDe<'/unidades-medida', 'get'>>(urlApi(`/unidades-medida`), { params })
      .pipe(
        map((r) => {
          const meta = r.meta as unknown as {
            total: number;
            filtros_aplicados?: Record<string, unknown>;
            permisos?: Record<string, boolean>;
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

  crear(payload: UnidadMedidaFormPayload): Observable<UnidadMedida> {
    return this.http
      .post<RespuestaDe<'/unidades-medida', 'post'>>(urlApi(`/unidades-medida`), payload)
      .pipe(map((r) => r.data));
  }

  actualizar(id: number, payload: UnidadMedidaFormPayload): Observable<UnidadMedida> {
    return this.http
      .put<RespuestaDe<'/unidades-medida/{id}', 'put'>>(urlApi(`/unidades-medida/${id}`), payload)
      .pipe(map((r) => r.data));
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(urlApi(`/unidades-medida/${id}`));
  }
}
