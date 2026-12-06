import { RespuestaDe, CuerpoDe } from '@nianva/api-contrato';
import { urlApi, opcionesIdempotencia } from '@nianva/core-http';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { ProveedorSimple } from './producto.types';

export interface CompraItemPayload {
  lote_codigo?: string;
  fecha_caducidad?: string;
  variante_id: number;
  cantidad: number;
  precio_compra: number;
}

export interface CompraFormPayload {
  proveedor_id: number;
  numero_comprobante?: string | null;
  items: CompraItemPayload[];
}

export interface ProveedorFormPayload {
  razon_social: string;
}

/**
 * Puerta hacia CompraController/ProveedorController -- ver el reporte del
 * bug "no puedo ingresar stock": antes de esto no existia ningun servicio
 * de frontend que llamara a estos endpoints porque no existian.
 */
@Injectable({ providedIn: 'root' })
export class CompraService {
  private readonly http = inject(HttpClient);

  /**
   * Correccion (UI19-H6c3): /proveedores paso a Listado paginado. El
   * selector conserva el contrato (lista de activos) pidiendo la pagina
   * maxima y acepta `q`, que el backend busca en razon social, RFC y
   * telefono.
   */
  proveedores(busqueda = ''): Observable<ProveedorSimple[]> {
    const texto = busqueda.trim();
    return this.http
      .get<RespuestaDe<'/proveedores', 'get'>>(urlApi(`/proveedores`), {
        params: { rows: 100, filtro_activo: 1, ...(texto === '' ? {} : { q: texto }) },
      })
      .pipe(map((r) => r.data));
  }

  crearProveedor(payload: ProveedorFormPayload): Observable<ProveedorSimple> {
    const cuerpo: CuerpoDe<'/proveedores', 'post'> = payload;
    return this.http
      .post<RespuestaDe<'/proveedores', 'post'>>(urlApi(`/proveedores`), cuerpo)
      .pipe(map((r) => r.data));
  }

  registrar(payload: CompraFormPayload, llaveIdempotencia?: string): Observable<void> {
    const cuerpo: CuerpoDe<'/compras', 'post'> = payload;
    return this.http
      .post<RespuestaDe<'/compras', 'post'>>(urlApi(`/compras`), cuerpo, opcionesIdempotencia(llaveIdempotencia))
      .pipe(map(() => undefined));
  }
}
