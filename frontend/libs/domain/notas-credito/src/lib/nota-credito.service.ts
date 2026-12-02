import { operations, RespuestaDe } from '@nianva/api-contrato';
import { ConsultaPagina, urlApi } from '@nianva/core-http';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { NotaCredito } from './nota-credito.types';

export type FiltrosNotasCredito = NonNullable<operations['notaCredito.index']['parameters']['query']>;

export interface ConsultaNotasCredito extends ConsultaPagina {
  filtros?: FiltrosNotasCredito;
}

export interface NotasCreditoPagina {
  data: NotaCredito[];
  total: number;
  filtrosAplicados?: Record<string, unknown>;
  permisos?: Record<string, boolean>;
}

/**
 * NotaCreditoController (backend) es de solo lectura: las notas de credito
 * se crean unicamente como efecto de una Devolucion con tipo_reembolso =
 * 'nota_credito' (ver DevolucionService), y se consumen unicamente dentro
 * de VentaController::store() via nota_credito_id. No existe store()/
 * update()/destroy() en el controller ni rutas para ellos -- por eso este
 * servicio solo expone lectura.
 */
@Injectable({ providedIn: 'root' })
export class NotaCreditoService {
  private readonly http = inject(HttpClient);

  listar(evento: ConsultaNotasCredito, busqueda: string): Observable<NotasCreditoPagina> {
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
      .get<RespuestaDe<'/notas-credito', 'get'>>(urlApi('/notas-credito'), {
        params,
      })
      .pipe(
        map((r) => ({ data: r.data, total: r.meta.total, filtrosAplicados: r.meta.filtros_aplicados, permisos: r.meta.permisos })),
      );
  }

  obtener(id: string): Observable<NotaCredito> {
    return this.http
      .get<RespuestaDe<'/notas-credito/{notaCredito}', 'get'>>(
        urlApi(`/notas-credito/${id}`),
      )
      .pipe(map((r) => r.data));
  }

  activasPorCliente(clienteId: string): Observable<NotaCredito[]> {
    return this.http
      .get<RespuestaDe<'/clientes/{cliente}/notas-credito', 'get'>>(
        urlApi(`/clientes/${clienteId}/notas-credito`),
      )
      .pipe(map((r) => r.data));
  }
}
