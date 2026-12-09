import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { CuerpoDe, RespuestaDe } from '@nianva/api-contrato';
import { urlApi, opcionesIdempotencia } from '@nianva/core-http';
import { Observable, map } from 'rxjs';

import { Gasto, GastoDetalle } from './gasto.types';

/**
 * Sin pantalla propia -- vive dentro de la vista de caja (ver
 * CajaComponent). listar() siempre pide la sesion de caja puntual (la
 * que ya conoce CajaComponent via CajaService.actual()), nunca un
 * historial general.
 * I4: el historial utiliza su servicio paginado; Caja mantiene esta consulta puntual.
 */
@Injectable({ providedIn: 'root' })
export class GastoService {
  private readonly http = inject(HttpClient);

  listar(cajaSesionId: string): Observable<Gasto[]> {
    return this.http
      .get<RespuestaDe<'/gastos', 'get'>>(urlApi(`/gastos`), { params: { caja_sesion_id: cajaSesionId } })
      .pipe(map((r) => r.data));
  }

  registrar(descripcion: string, monto: number, llaveIdempotencia?: string, categoriaId?: number): Observable<Gasto> {
    const cuerpo: CuerpoDe<'/gastos', 'post'> = { descripcion, monto, ...(categoriaId === undefined ? {} : { categoria_id: categoriaId }) };

    return this.http
      .post<RespuestaDe<'/gastos', 'post'>>(urlApi(`/gastos`), cuerpo, opcionesIdempotencia(llaveIdempotencia))
      .pipe(map((r) => r.data));
  }

  categoriasActivas() {
    return this.http.get<RespuestaDe<'/gastos/categorias/opciones', 'get'>>(urlApi('/gastos/categorias/opciones'))
      .pipe(map(({ data }) => data));
  }

  obtener(id: string): Observable<GastoDetalle> {
    return this.http.get<RespuestaDe<'/gastos/{gasto}', 'get'>>(urlApi('/gastos/' + id))
      .pipe(map(({ data }) => data));
  }

  anular(id: string, motivo: string, llave: string): Observable<GastoDetalle> {
    return this.http.post<RespuestaDe<'/gastos/{gasto}/anular', 'post'>>(
      urlApi('/gastos/' + id + '/anular'), { motivo }, opcionesIdempotencia(llave),
    ).pipe(map(({ data }) => data));
  }
}
