import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { CuerpoDe, operations, RespuestaDe } from '@nianva/api-contrato';
import { ConsultaPagina, urlApi } from '@nianva/core-http';
import { Observable, map } from 'rxjs';

import {
  Cliente,
  ClientesPagina,
  ClientesPermisos,
  VentaResumen,
} from './cliente.types';

export type FiltrosClientes = NonNullable<operations['cliente.index']['parameters']['query']>;

export interface ConsultaClientes extends ConsultaPagina {
  filtros?: FiltrosClientes;
}

export interface ClienteFormPayload {
  nombre: string;
  documento_fiscal?: string | null;
  telefono?: string | null;
  correo?: string | null;
  direccion?: string | null;
  limite_credito?: number | null;
  dias_credito?: number | null;
}

@Injectable({ providedIn: 'root' })
export class ClienteService {
  private readonly http = inject(HttpClient);

  /**
   * Traduce ConsultaPagina (paginacion/orden de nucleo-data-table) al
   * contrato de ClienteController::index() -- page/rows/sort_field/
   * sort_order/filtro_<campo>. `busqueda` es un input propio de la lista
   * (no del DataTableComponent, ver la decision de diseno en el reporte),
   * se manda como filtro por nombre.
   * Correccion (UI19-H6c1a): ahora se manda como `q`; el backend busca en nombre, RFC, documento fiscal o telefono.
   */
  listar(
    evento: ConsultaClientes,
    busqueda: string,
  ): Observable<ClientesPagina> {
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
      .get<RespuestaDe<'/clientes', 'get'>>(urlApi(`/clientes`), { params })
      .pipe(
        map((respuesta) => ({
          data: respuesta.data,
          total: respuesta.meta.total,
          filtrosAplicados: respuesta.meta.filtros_aplicados,
          permisos: respuesta.meta.permisos,
        })),
      );
  }

  obtener(
    id: string,
  ): Observable<{
    cliente: Cliente;
    permisos: Omit<ClientesPermisos, 'crear'>;
  }> {
    return this.http
      .get<RespuestaDe<'/clientes/{cliente}', 'get'>>(urlApi(`/clientes/${id}`))
      .pipe(
        map((r) => ({ cliente: r.data, permisos: r.meta.permisos })),
      );
  }

  crear(payload: ClienteFormPayload): Observable<Cliente> {
    const cuerpo: CuerpoDe<'/clientes', 'post'> = payload;

    return this.http
      .post<RespuestaDe<'/clientes', 'post'>>(urlApi(`/clientes`), cuerpo)
      .pipe(map((r) => r.data));
  }

  actualizar(id: string, payload: ClienteFormPayload): Observable<Cliente> {
    const cuerpo: CuerpoDe<'/clientes/{cliente}', 'put'> = payload;

    return this.http
      .put<RespuestaDe<'/clientes/{cliente}', 'put'>>(
        urlApi(`/clientes/${id}`),
        cuerpo,
      )
      .pipe(map((r) => r.data));
  }

  desactivar(id: string): Observable<Cliente> {
    return this.http
      .patch<RespuestaDe<'/clientes/{cliente}/desactivar', 'patch'>>(
        urlApi(`/clientes/${id}/desactivar`),
        {},
      )
      .pipe(map((r) => r.data));
  }

  ventas(id: string): Observable<VentaResumen[]> {
    return this.http
      .get<RespuestaDe<'/clientes/{cliente}/ventas', 'get'>>(
        urlApi(`/clientes/${id}/ventas`),
      )
      .pipe(map((r) => r.data));
  }
}
