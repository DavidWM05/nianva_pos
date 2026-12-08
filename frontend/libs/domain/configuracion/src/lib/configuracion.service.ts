import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { CuerpoDe, RespuestaDe } from '@nianva/api-contrato';
import { urlApi } from '@nianva/core-http';
import { Observable, map } from 'rxjs';

import {
  ConfiguracionSeguridad,
  ConfiguracionTenant,
  ConfiguracionTenantFormPayload,
  LicenciaLocal,
} from './configuracion.types';

@Injectable({ providedIn: 'root' })
export class ConfiguracionService {
  private readonly http = inject(HttpClient);

  obtener(): Observable<ConfiguracionTenant> {
    return this.http
      .get<RespuestaDe<'/configuracion', 'get'>>(urlApi(`/configuracion`))
      .pipe(map((r) => r.data));
  }

  actualizar(payload: ConfiguracionTenantFormPayload): Observable<ConfiguracionTenant> {
    const cuerpo: CuerpoDe<'/configuracion', 'put'> = payload;

    return this.http
      .put<RespuestaDe<'/configuracion', 'put'>>(urlApi(`/configuracion`), cuerpo)
      .pipe(map((r) => r.data));
  }

  /**
   * Subconjunto publico (sin permiso configuracion.editar) que otros
   * modulos pueden leer -- ver ConfiguracionController::publica(). Hoy
   * solo trae codigo_barras_automatico (ver ProductoDetalleComponent).
   */
  publica(inventario = false): Observable<{
    codigo_barras_automatico: boolean; dias_aviso_caducidad?: number; margen_objetivo?: string | null; tasa_iva_default?: string;
    /** D5: abreviatura de la unidad con que nace una variante (la del perfil, o pieza). */
    unidad_por_defecto?: string;
  }> {
    return this.http.get<RespuestaDe<'/configuracion/publica', 'get'>>(urlApi('/configuracion/publica'),
      inventario ? { params: { inventario: 1 } } : undefined);
  }

  /**
   * 404/403 si no hay tenant activo o el usuario no tiene el permiso
   * configuracion.ver -- el llamador decide como reaccionar (ver
   * ConfiguracionComponent: oculta la seccion en vez de mostrar un error).
   * Movido desde el perfil de Preferencias (ver el reporte): estos dias
   * son politica de toda la empresa, no algo personal.
   */
  obtenerSeguridad(): Observable<ConfiguracionSeguridad> {
    return this.http.get<RespuestaDe<'/configuracion-seguridad', 'get'>>(urlApi(`/configuracion-seguridad`));
  }

  actualizarSeguridad(payload: ConfiguracionSeguridad): Observable<ConfiguracionSeguridad> {
    const cuerpo: CuerpoDe<'/configuracion-seguridad', 'put'> = payload;

    return this.http.put<RespuestaDe<'/configuracion-seguridad', 'put'>>(urlApi(`/configuracion-seguridad`), cuerpo);
  }

  activar(codigo: string): Observable<LicenciaLocal> {
    const cuerpo: CuerpoDe<'/licencia-local/activar', 'post'> = { codigo };

    return this.http
      .post<RespuestaDe<'/licencia-local/activar', 'post'>>(urlApi(`/licencia-local/activar`), cuerpo)
      .pipe(map((r) => r.data));
  }

  /**
   * 404 si el tenant no tiene una licencia local registrada -- el llamador
   * decide como reaccionar (ver ConfiguracionComponent: oculta la sección
   * en vez de mostrar un error).
   */
  obtenerLicencia(): Observable<LicenciaLocal> {
    return this.http
      .get<RespuestaDe<'/licencia-local', 'get'>>(urlApi(`/licencia-local`))
      .pipe(map((r) => r.data));
  }
}
