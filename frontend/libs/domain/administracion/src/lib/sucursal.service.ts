import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { RespuestaDe } from '@nianva/api-contrato';
import { urlApi } from '@nianva/core-http';
import { Observable, map } from 'rxjs';

export type SucursalSimple = Pick<RespuestaDe<'/sucursales', 'get'>['data'][number], 'id' | 'nombre'>;

export interface SucursalAdministracion {
  id: number;
  nombre: string;
  direccion: string | null;
  telefono: string | null;
  activo: boolean;
}

export interface SucursalFormPayload {
  nombre?: string;
  direccion?: string | null;
  telefono?: string | null;
}

export interface SucursalPagina {
  data: SucursalAdministracion[];
  meta: {
    total: number;
    page: number;
    rows: number;
    filtros_aplicados: Record<string, unknown>;
    permisos: Record<string, boolean>;
    limite?: { maximo: number; uso: number };
  };
}

/**
 * Catalogo de apoyo simple -- selector de sucursal del formulario de Usuario, sin CRUD propio (fuera de alcance de esta fase).
 *
 * SUC agrega la administracion de sucursales; listar() conserva su contrato.
 */
@Injectable({ providedIn: 'root' })
export class SucursalService {
  private readonly http = inject(HttpClient);

  listar(): Observable<SucursalSimple[]> {
    return this.http.get<RespuestaDe<'/sucursales', 'get'>>(urlApi(`/sucursales`)).pipe(map((r) => r.data));
  }
}

@Injectable({ providedIn: 'root' })
export class SucursalAdminService {
  private readonly http = inject(HttpClient);

  listar(parametros: Record<string, string | number>): Observable<SucursalPagina> {
    return this.http
      .get<RespuestaDe<'/administracion/sucursales', 'get'>>(urlApi('/administracion/sucursales'), { params: parametros })
      .pipe(map((respuesta) => respuesta as SucursalPagina));
  }

  obtener(id: number): Observable<SucursalAdministracion> {
    return this.http
      .get<RespuestaDe<'/sucursales/{sucursal}', 'get'>>(urlApi(`/sucursales/${id}`))
      .pipe(map((r) => r.data as SucursalAdministracion));
  }

  crear(payload: SucursalFormPayload): Observable<SucursalAdministracion> {
    return this.http
      .post<RespuestaDe<'/sucursales', 'post'>>(urlApi('/sucursales'), payload)
      .pipe(map((r) => r.data as SucursalAdministracion));
  }

  actualizar(id: number, payload: SucursalFormPayload): Observable<SucursalAdministracion> {
    return this.http
      .put<RespuestaDe<'/sucursales/{sucursal}', 'put'>>(urlApi(`/sucursales/${id}`), payload)
      .pipe(map((r) => r.data as SucursalAdministracion));
  }

  cambiarEstado(id: number, activo: boolean): Observable<SucursalAdministracion> {
    return this.http
      .patch<RespuestaDe<'/sucursales/{sucursal}/estado', 'patch'>>(urlApi(`/sucursales/${id}/estado`), { activo })
      .pipe(map((r) => r.data as SucursalAdministracion));
  }
}
