import { CuerpoDe, operations, RespuestaDe } from '@nianva/api-contrato';
import { CODIGOS_EN_PANTALLA, ConsultaPagina, urlApi, opcionesIdempotencia } from '@nianva/core-http';
import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { Cotizacion, CotizacionCrearPayload, CotizacionFormPayload } from './cotizacion.types';

export interface CotizacionesPermisos {
  crear: boolean;
  editar: boolean;
  eliminar: boolean;
  precio_manual?: boolean;
}

export type FiltrosCotizaciones = NonNullable<operations['cotizacion.index']['parameters']['query']>;

export interface ConsultaCotizaciones extends ConsultaPagina {
  filtros?: FiltrosCotizaciones;
}

export interface CotizacionesPagina {
  data: Cotizacion[];
  total: number;
  filtrosAplicados?: Record<string, unknown>;
  permisos: CotizacionesPermisos;
}

// El contrato declara meta.permisos como un booleano por acción; una acción que no llega
// cuenta como no permitida.
function permisosDesde(permisos: Record<string, boolean>): CotizacionesPermisos {
  return {
    crear: permisos['crear'] === true,
    editar: permisos['editar'] === true,
    eliminar: permisos['eliminar'] === true,
    precio_manual: permisos['precio_manual'] === true,
  };
}

@Injectable({ providedIn: 'root' })
export class CotizacionService {
  private readonly http = inject(HttpClient);
  // La pantalla muestra su propio mensaje para `sucursal_requerida` (ARQ-12); el resto, el interceptor.
  private readonly sucursalEnPantalla = new HttpContext().set(CODIGOS_EN_PANTALLA, ['sucursal_requerida']);

  listar(evento: ConsultaCotizaciones, busqueda: string): Observable<CotizacionesPagina> {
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
      .get<RespuestaDe<'/cotizaciones', 'get'>>(urlApi(`/cotizaciones`), {
        params,
      })
      .pipe(map((r) => ({ data: r.data, total: r.meta.total, filtrosAplicados: r.meta.filtros_aplicados, permisos: permisosDesde(r.meta.permisos) })));
  }

  permisos(): Observable<CotizacionesPermisos> {
    return this.http
      .get<RespuestaDe<'/cotizaciones', 'get'>>(urlApi('/cotizaciones'), {
        params: new HttpParams().set('rows', 1),
      })
      .pipe(map((r) => permisosDesde(r.meta.permisos)));
  }
  obtener(id: string): Observable<Cotizacion> {
    return this.http.get<RespuestaDe<'/cotizaciones/{cotizacion}', 'get'>>(urlApi(`/cotizaciones/${id}`)).pipe(map((r) => r.data));
  }

  crear(payload: CotizacionCrearPayload): Observable<Cotizacion> {
    const cuerpo: CuerpoDe<'/cotizaciones', 'post'> = payload;
    return this.http
      .post<RespuestaDe<'/cotizaciones', 'post'>>(urlApi(`/cotizaciones`), cuerpo, { context: this.sucursalEnPantalla })
      .pipe(map((r) => r.data));
  }

  actualizar(id: string, payload: CotizacionFormPayload): Observable<Cotizacion> {
    const cuerpo: CuerpoDe<'/cotizaciones/{cotizacion}', 'put'> = payload;
    return this.http
      .put<RespuestaDe<'/cotizaciones/{cotizacion}', 'put'>>(urlApi(`/cotizaciones/${id}`), cuerpo, { context: this.sucursalEnPantalla })
      .pipe(map((r) => r.data));
  }

  anular(id: string): Observable<void> {
    return this.http.delete<RespuestaDe<'/cotizaciones/{cotizacion}', 'delete'>>(urlApi(`/cotizaciones/${id}`)).pipe(map(() => undefined));
  }

  /**
   * CotizacionService::convertirAVenta() (backend) solo acepta un unico
   * `metodo_pago_id` por el total completo -- no hay pago mixto ni
   * monto_recibido/cambio (el docblock del metodo los menciona pero el
   * codigo nunca los lee). No inventar ese campo aqui.
   */
  convertir(id: string, metodoPagoId: number, llaveIdempotencia?: string): Observable<{ ventaId: string }> {
    const cuerpo: CuerpoDe<'/cotizaciones/{cotizacion}/convertir', 'post'> = { metodo_pago_id: metodoPagoId };
    return this.http
      .post<RespuestaDe<'/cotizaciones/{cotizacion}/convertir', 'post'>>(urlApi(`/cotizaciones/${id}/convertir`), cuerpo, opcionesIdempotencia(llaveIdempotencia))
      .pipe(map((r) => ({ ventaId: r.venta_id })));
  }
}
