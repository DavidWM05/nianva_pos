import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { CuerpoDe, RespuestaDe } from '@nianva/api-contrato';
import { ConsultaPagina, urlApi } from '@nianva/core-http';
import { Observable, map } from 'rxjs';

import { Cupon, CuponesPagina, CuponesPermisos } from './cupon.types';

export interface CuponFormPayload {
  codigo: string;
  nombre: string;
  tipo: 'porcentaje' | 'monto_fijo';
  porcentaje?: CuerpoDe<'/cupones', 'post'>['porcentaje'];
  monto?: CuerpoDe<'/cupones', 'post'>['monto'];
  uso_maximo?: number | null;
  uso_maximo_por_cliente?: number | null;
  fecha_inicio?: string | null;
  fecha_fin?: string | null;
}

/** Filtros que acepta CuponController::index() ademas de `q`, paginacion y orden. */
export interface FiltrosCupones {
  filtro_activo?: string;
  filtro_tipo?: string;
  filtro_vigencia?: string;
}

export interface ConsultaCupones extends ConsultaPagina {
  filtros?: FiltrosCupones;
}

@Injectable({ providedIn: 'root' })
export class CuponService {
  private readonly http = inject(HttpClient);

  listar(
    evento: ConsultaCupones,
    busqueda: string,
  ): Observable<CuponesPagina> {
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
      .get<RespuestaDe<'/cupones', 'get'>>(urlApi(`/cupones`), { params })
      .pipe(
        map((r) => {
          const meta = r.meta as {
            total: number;
            filtros_aplicados?: Record<string, unknown>;
            permisos: CuponesPermisos;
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

  /** Mismo contrato que ClienteService.obtener() -- permisos sin 'crear' (show() no lo necesita). */
  obtener(
    id: number,
  ): Observable<{ cupon: Cupon; permisos: Omit<CuponesPermisos, 'crear'> }> {
    return this.http
      .get<RespuestaDe<'/cupones/{cupon}', 'get'>>(urlApi(`/cupones/${id}`))
      .pipe(
        map((r) => ({ cupon: r.data, permisos: r.meta.permisos })),
      );
  }

  crear(payload: CuponFormPayload): Observable<Cupon> {
    const cuerpo: CuerpoDe<'/cupones', 'post'> = payload;

    return this.http
      .post<RespuestaDe<'/cupones', 'post'>>(urlApi(`/cupones`), cuerpo)
      .pipe(map((r) => r.data));
  }

  actualizar(id: number, payload: CuponFormPayload): Observable<Cupon> {
    const cuerpo: CuerpoDe<'/cupones/{cupon}', 'put'> = payload;

    return this.http
      .put<RespuestaDe<'/cupones/{cupon}', 'put'>>(
        urlApi(`/cupones/${id}`),
        cuerpo,
      )
      .pipe(map((r) => r.data));
  }

  desactivar(id: number): Observable<Cupon> {
    return this.http
      .patch<RespuestaDe<'/cupones/{cupon}/desactivar', 'patch'>>(
        urlApi(`/cupones/${id}/desactivar`),
        {},
      )
      .pipe(map((r) => r.data));
  }
}
