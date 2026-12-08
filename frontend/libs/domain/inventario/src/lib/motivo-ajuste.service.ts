import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { CuerpoDe, RespuestaDe } from '@nianva/api-contrato';
import { urlApi } from '@nianva/core-http';
import { Observable, map } from 'rxjs';

import { MotivoAjuste, MotivoAjustePayload, MotivosAjustePermisos } from './motivo-ajuste.types';

/** D28: detalle, alta, edición y baja del catálogo de motivos, y la lista del selector. */
@Injectable({ providedIn: 'root' })
export class MotivoAjusteService {
  private readonly http = inject(HttpClient);

  /** Los activos, por nombre, para elegir el motivo de un movimiento manual. */
  activos(): Observable<MotivoAjuste[]> {
    const params = new HttpParams().set('solo_activos', 1);
    return this.http
      .get<RespuestaDe<'/inventario/motivos-ajuste', 'get'>>(urlApi('/inventario/motivos-ajuste'), { params })
      .pipe(map((r) => r.data));
  }

  obtener(id: number): Observable<{ motivo: MotivoAjuste; permisos: MotivosAjustePermisos }> {
    return this.http
      .get<RespuestaDe<'/inventario/motivos-ajuste/{motivoAjuste}', 'get'>>(urlApi(`/inventario/motivos-ajuste/${id}`))
      .pipe(map((r) => ({ motivo: r.data, permisos: r.meta.permisos })));
  }

  crear(payload: MotivoAjustePayload): Observable<MotivoAjuste> {
    const cuerpo: CuerpoDe<'/inventario/motivos-ajuste', 'post'> = payload;
    return this.http
      .post<RespuestaDe<'/inventario/motivos-ajuste', 'post'>>(urlApi('/inventario/motivos-ajuste'), cuerpo)
      .pipe(map((r) => r.data));
  }

  actualizar(id: number, payload: MotivoAjustePayload): Observable<MotivoAjuste> {
    const cuerpo: CuerpoDe<'/inventario/motivos-ajuste/{motivoAjuste}', 'put'> = payload;
    return this.http
      .put<RespuestaDe<'/inventario/motivos-ajuste/{motivoAjuste}', 'put'>>(urlApi(`/inventario/motivos-ajuste/${id}`), cuerpo)
      .pipe(map((r) => r.data));
  }

  /** Reactivar es editar con activo en true, como en los demás maestros; nombre y tipo no cambian. */
  reactivar(motivo: MotivoAjuste): Observable<MotivoAjuste> {
    return this.actualizar(motivo.id, { nombre: motivo.nombre, tipo: motivo.tipo, activo: true });
  }

  desactivar(id: number): Observable<MotivoAjuste> {
    return this.http
      .patch<RespuestaDe<'/inventario/motivos-ajuste/{motivoAjuste}/desactivar', 'patch'>>(
        urlApi(`/inventario/motivos-ajuste/${id}/desactivar`), {},
      )
      .pipe(map((r) => r.data));
  }
}
