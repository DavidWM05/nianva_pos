import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type {
  EnviarTraspasoRequest, ImpresoTraspasoResource, RecibirTraspasoRequest, SucursalTraspasoResource, TraspasoResource,
} from '@nianva/api-contrato';
import { opcionesIdempotencia, urlApi } from '@nianva/core-http';
import { map } from 'rxjs';

/**
 * Traspasos entre sucursales (C4): enviar, recibir y cancelar llevan la llave de idempotencia de
 * la pantalla; reintentar la misma operación reutiliza la llave.
 */
@Injectable({ providedIn: 'root' })
export class TraspasoService {
  private readonly http = inject(HttpClient);
  private readonly base = '/inventario/traspasos';

  obtener(id: string) {
    return this.http.get<{ data: TraspasoResource }>(urlApi(this.base + '/' + id)).pipe(map(({ data }) => data));
  }

  /** Las sucursales activas del negocio, para elegir el destino y filtrar el listado. */
  sucursales() {
    return this.http.get<{ data: SucursalTraspasoResource[] }>(urlApi(this.base + '/sucursales')).pipe(map(({ data }) => data));
  }

  enviar(cuerpo: EnviarTraspasoRequest, llave: string) {
    return this.http.post<{ data: TraspasoResource }>(urlApi(this.base), cuerpo, opcionesIdempotencia(llave))
      .pipe(map(({ data }) => data));
  }

  recibir(id: string, cuerpo: RecibirTraspasoRequest, llave: string) {
    return this.http.post<{ data: TraspasoResource }>(urlApi(this.base + '/' + id + '/recibir'), cuerpo, opcionesIdempotencia(llave))
      .pipe(map(({ data }) => data));
  }

  cancelar(id: string, llave: string) {
    return this.http.post<{ data: TraspasoResource }>(urlApi(this.base + '/' + id + '/cancelar'), {}, opcionesIdempotencia(llave))
      .pipe(map(({ data }) => data));
  }

  /** La foto para la remisión: encabezado del negocio y de la sucursal de origen, y el traspaso. */
  impreso(id: string) {
    return this.http.get<{ data: ImpresoTraspasoResource }>(urlApi(this.base + '/' + id + '/impreso')).pipe(map(({ data }) => data));
  }
}
