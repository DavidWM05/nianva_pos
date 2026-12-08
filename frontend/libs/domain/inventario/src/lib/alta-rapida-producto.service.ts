import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { AltaRapidaProductoRequest, ProductoRapidoResource } from '@nianva/api-contrato';
import { opcionesIdempotencia, urlApi } from '@nianva/core-http';
import { map } from 'rxjs';

export type ProductoRapido = ProductoRapidoResource;
export type AltaRapidaProducto = AltaRapidaProductoRequest;

/** D4: POST /productos/rapido, con llave de idempotencia (el reintento no duplica el producto). */
@Injectable({ providedIn: 'root' })
export class AltaRapidaProductoApiService {
  private readonly http = inject(HttpClient);

  crear(cuerpo: AltaRapidaProducto, llave: string) {
    return this.http.post<{ data: ProductoRapido }>(urlApi('/productos/rapido'), cuerpo, opcionesIdempotencia(llave))
      .pipe(map(({ data }) => data));
  }
}
