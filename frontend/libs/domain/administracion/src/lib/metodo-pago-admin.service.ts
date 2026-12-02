import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { CuerpoDe, RespuestaDe } from '@nianva/api-contrato';
import { ConsultaPagina, urlApi } from '@nianva/core-http';
import { Observable, map } from 'rxjs';

import { MetodoPagoAdmin, MetodosPagoPagina, MetodosPagoPermisos, TipoMetodoPago } from './metodo-pago.types';

export interface MetodoPagoFormPayload {
  nombre: string;
  tipo: TipoMetodoPago;
  incluir_en_financiero: boolean;
}

/** Filtros que acepta MetodoPagoController::index() ademas de `q`, paginacion y orden. */
export interface FiltrosMetodosPago {
  filtro_activo?: string;
  filtro_tipo?: string;
}

export interface ConsultaMetodosPago extends ConsultaPagina {
  filtros?: FiltrosMetodosPago;
}

/**
 * CRUD de administracion sobre el mismo endpoint /api/metodos-pago que ya
 * usa MetodoPagoService (TPV) para el selector simple de la venta -- ver
 * el reporte de Fase C. Nombrado *Admin para no chocar con ese servicio.
 * Correccion (UI19-H6c3): el listado usa `q` y los filtros de catalogo; la
 * rama `solo_activos=1` sigue siendo el contrato del selector del TPV.
 */
@Injectable({ providedIn: 'root' })
export class MetodoPagoAdminService {
  private readonly http = inject(HttpClient);

  listar(evento: ConsultaMetodosPago, busqueda: string): Observable<MetodosPagoPagina> {
    const rows = evento.rows || 25;
    const page = Math.floor(evento.first / rows) + 1;

    let params = new HttpParams().set('page', page).set('rows', rows);
    if (evento.sortField) {
      params = params.set('sort_field', evento.sortField).set('sort_order', evento.sortOrder === -1 ? 'desc' : 'asc');
    }
    if (busqueda.trim()) {
      params = params.set('q', busqueda.trim());
    }

    for (const [clave, valor] of Object.entries(evento.filtros ?? {})) {
      if (valor === null || valor === undefined) continue;
      params = params.set(clave, String(valor));
    }

    return this.http
      .get<RespuestaDe<'/metodos-pago', 'get'>>(urlApi(`/metodos-pago`), { params })
      .pipe(
        map((r) => {
          // Sin solo_activos la respuesta trae meta (la otra rama del contrato es el selector del TPV).
          if (!('meta' in r)) {
            return { data: [], total: 0, permisos: { crear: false, editar: false, eliminar: false } };
          }
          const meta = r.meta as {
            total: number;
            filtros_aplicados?: Record<string, unknown>;
            permisos: MetodosPagoPagina['permisos'];
          };
          return { data: r.data, total: meta.total, filtrosAplicados: meta.filtros_aplicados, permisos: meta.permisos };
        }),
      );
  }

  obtener(id: number): Observable<{ metodoPago: MetodoPagoAdmin; permisos: MetodosPagoPermisos }> {
    return this.http
      .get<RespuestaDe<'/metodos-pago/{metodoPago}', 'get'>>(urlApi(`/metodos-pago/${id}`))
      .pipe(map((r) => ({ metodoPago: r.data, permisos: r.meta.permisos })));
  }

  crear(payload: MetodoPagoFormPayload): Observable<MetodoPagoAdmin> {
    const cuerpo: CuerpoDe<'/metodos-pago', 'post'> = payload;

    return this.http
      .post<RespuestaDe<'/metodos-pago', 'post'>>(urlApi(`/metodos-pago`), cuerpo)
      .pipe(map((r) => r.data));
  }

  actualizar(id: number, payload: MetodoPagoFormPayload): Observable<MetodoPagoAdmin> {
    return this.http
      .put<RespuestaDe<'/metodos-pago/{metodoPago}', 'put'>>(urlApi(`/metodos-pago/${id}`), payload)
      .pipe(map((r) => r.data));
  }

  desactivar(id: number): Observable<MetodoPagoAdmin> {
    return this.http
      .patch<RespuestaDe<'/metodos-pago/{metodoPago}/desactivar', 'patch'>>(urlApi(`/metodos-pago/${id}/desactivar`), {})
      .pipe(map((r) => r.data));
  }
}
