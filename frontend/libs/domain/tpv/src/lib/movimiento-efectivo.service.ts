import type { CuerpoDe, RespuestaDe } from '@nianva/api-contrato';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { opcionesIdempotencia, opcionesOperacionSupervisada, urlApi } from '@nianva/core-http';
import { map } from 'rxjs';

const ruta = '/caja/movimientos-efectivo';
const detalle = '/caja/movimientos-efectivo/{movimiento}';
const anulacion = '/caja/movimientos-efectivo/{movimiento}/anular';

export type RegistroEfectivo = CuerpoDe<typeof ruta, 'post'>;
export type MovimientoEfectivo = RespuestaDe<typeof ruta, 'get'>['data'][number];

@Injectable({ providedIn: 'root' })
export class MovimientoEfectivoService {
  private readonly http = inject(HttpClient);

  listar(caja: string) {
    return this.http.get<RespuestaDe<typeof ruta, 'get'>>(urlApi(ruta), { params: { caja_sesion_id: caja } })
      .pipe(map(({ data }) => data));
  }

  obtener(id: string) {
    return this.http.get<RespuestaDe<typeof detalle, 'get'>>(urlApi(ruta + '/' + id)).pipe(map(({ data }) => data));
  }

  registrar(datos: RegistroEfectivo, llave: string, token?: string) {
    return this.http.post<RespuestaDe<typeof ruta, 'post'>>(urlApi(ruta), datos, opcionesOperacionSupervisada(llave, token))
      .pipe(map(({ data }) => data));
  }

  anular(id: string, motivo: string, llave: string) {
    return this.http.post<RespuestaDe<typeof anulacion, 'post'>>(
      urlApi(ruta + '/' + id + '/anular'), { motivo }, opcionesIdempotencia(llave),
    ).pipe(map(({ data }) => data));
  }
}
