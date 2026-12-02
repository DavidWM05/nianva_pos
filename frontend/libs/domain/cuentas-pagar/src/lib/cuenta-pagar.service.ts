import { RespuestaDe, CuerpoDe, operations } from '@nianva/api-contrato';
import { ConsultaPagina, urlApi, opcionesIdempotencia } from '@nianva/core-http';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import {
  CuentaPagar,
  EstadoCuentaPagar,
  RegistrarPagoPayload,
  ReporteCuentasPagar,
} from './cuenta-pagar.types';

export type FiltrosCuentasPagar = NonNullable<operations['cuentaPagar.index']['parameters']['query']>;

export interface ConsultaCuentasPagar extends ConsultaPagina {
  filtros?: FiltrosCuentasPagar;
}

export interface CuentasPagarPagina {
  data: CuentaPagar[];
  total: number;
  filtrosAplicados?: Record<string, unknown>;
  permisos?: Record<string, boolean>;
}

export interface RegistrarPagoRespuesta {
  saldoPendiente: string;
  estado: EstadoCuentaPagar;
}

/**
 * CuentaPagarController no tiene store(): las cuentas se crean
 * automaticamente desde una Compra (ver CuentasPagarService::crearDesdeCompra()).
 * Solo se exponen lectura + registrar pago + anular.
 */
@Injectable({ providedIn: 'root' })
export class CuentaPagarService {
  private readonly http = inject(HttpClient);

  listar(evento: ConsultaCuentasPagar, busqueda: string): Observable<CuentasPagarPagina> {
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
      .get<RespuestaDe<'/cuentas-pagar', 'get'>>(urlApi('/cuentas-pagar'), {
        params,
      })
      .pipe(
        map((r) => ({ data: r.data, total: r.meta.total, filtrosAplicados: r.meta.filtros_aplicados, permisos: r.meta.permisos })),
      );
  }

  obtener(id: string): Observable<CuentaPagar> {
    return this.http
      .get<RespuestaDe<'/cuentas-pagar/{cuentaPagar}', 'get'>>(
        urlApi(`/cuentas-pagar/${id}`),
      )
      .pipe(map((r) => r.data));
  }

  registrarPago(
    id: string,
    payload: RegistrarPagoPayload,
    llaveIdempotencia?: string,
  ): Observable<RegistrarPagoRespuesta> {
    const cuerpo: CuerpoDe<'/cuentas-pagar/{cuentaPagar}/pagos', 'post'> = payload;

    return this.http
      .post<RespuestaDe<'/cuentas-pagar/{cuentaPagar}/pagos', 'post'>>(
        urlApi(`/cuentas-pagar/${id}/pagos`),
        cuerpo,
        opcionesIdempotencia(llaveIdempotencia),
      )
      .pipe(
        map((r) => {
          const cuenta = r.data.cuenta;
          return {
            saldoPendiente: cuenta.saldo_pendiente,
            estado: cuenta.estado,
          };
        }),
      );
  }

  anular(id: string, llaveIdempotencia?: string): Observable<void> {
    return this.http
      .post<RespuestaDe<'/cuentas-pagar/{cuentaPagar}/anular', 'post'>>(
        urlApi(`/cuentas-pagar/${id}/anular`),
        {},
        opcionesIdempotencia(llaveIdempotencia),
      )
      .pipe(map(() => undefined));
  }

  /** limite: top-N proveedores por saldo pendiente en `por_proveedor` (backend acepta 1-50, default 10). */
  reporte(limite = 10): Observable<ReporteCuentasPagar> {
    return this.reportePaginado(limite).pipe(map((r) => r.data));
  }

  reportePaginado(limite = 10, page?: number, rows?: number): Observable<RespuestaDe<'/cuentas-pagar/reporte', 'get'>> {
    let params = new HttpParams().set('limite', limite);
    if (page !== undefined) params = params.set('page', page);
    if (rows !== undefined) params = params.set('rows', rows);

    return this.http
      .get<RespuestaDe<'/cuentas-pagar/reporte', 'get'>>(
        urlApi(`/cuentas-pagar/reporte`),
        { params },
      );
  }
}
