import { RespuestaDe, CuerpoDe, operations } from '@nianva/api-contrato';
import { ConsultaPagina, urlApi, opcionesIdempotencia } from '@nianva/core-http';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import {
  PagarCuotaPayload,
  PlanPago,
  PlanPagoCrearPayload,
  PlanPagoCreado,
  PlanPagoCuota,
} from './plan-pago.types';

export interface PlanesPagoPermisos {
  crear: boolean;
}

export type FiltrosPlanesPago = NonNullable<operations['planPago.index']['parameters']['query']>;

export interface ConsultaPlanesPago extends ConsultaPagina {
  filtros?: FiltrosPlanesPago;
}

export interface PlanesPagoPagina {
  data: PlanPago[];
  total: number;
  filtrosAplicados?: Record<string, unknown>;
  permisos: PlanesPagoPermisos;
}

@Injectable({ providedIn: 'root' })
export class PlanPagoService {
  private readonly http = inject(HttpClient);

  listar(evento: ConsultaPlanesPago, busqueda: string): Observable<PlanesPagoPagina> {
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
      .get<RespuestaDe<'/planes-pago-cliente', 'get'>>(
        urlApi('/planes-pago-cliente'),
        { params },
      )
      .pipe(
        map((r) => ({
          data: r.data,
          total: r.meta.total,
          filtrosAplicados: r.meta.filtros_aplicados,
          permisos: r.meta.permisos,
        })),
      );
  }

  obtener(id: string): Observable<PlanPago> {
    return this.http
      .get<RespuestaDe<'/planes-pago-cliente/{plan}', 'get'>>(
        urlApi(`/planes-pago-cliente/${id}`),
      )
      .pipe(map((r) => r.data));
  }

  crearPlan(
    // DAT-08: ulid de la venta.
    ventaId: string,
    payload: PlanPagoCrearPayload,
    llaveIdempotencia?: string,
  ): Observable<PlanPagoCreado> {
    const cuerpo: CuerpoDe<'/ventas/{venta}/plan-pago', 'post'> = payload;

    return this.http
      .post<RespuestaDe<'/ventas/{venta}/plan-pago', 'post'>>(
        urlApi(`/ventas/${ventaId}/plan-pago`),
        cuerpo,
        opcionesIdempotencia(llaveIdempotencia),
      )
      .pipe(map((r) => r.data));
  }

  pagarCuota(
    planId: string,
    payload: PagarCuotaPayload,
    llaveIdempotencia?: string,
  ): Observable<PlanPagoCuota> {
    const cuerpo: CuerpoDe<'/planes-pago-cliente/{plan}/pagar-cuota', 'post'> =
      payload;

    return this.http
      .post<RespuestaDe<'/planes-pago-cliente/{plan}/pagar-cuota', 'post'>>(
        urlApi(`/planes-pago-cliente/${planId}/pagar-cuota`),
        cuerpo,
        opcionesIdempotencia(llaveIdempotencia),
      )
      .pipe(map((r) => r.data));
  }
}
