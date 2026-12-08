import { CuerpoDe, RespuestaDe } from '@nianva/api-contrato';
import { urlApi } from '@nianva/core-http';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { MetodoPago } from './metodo-pago.types';

@Injectable({ providedIn: 'root' })
export class MetodoPagoService {
  private readonly http = inject(HttpClient);

  /**
   * `solo_activos=1` preserva el contrato original de este endpoint (lista
   * plana sin paginar) -- MetodoPagoController ahora tiene CRUD completo
   * (ver el modulo de administracion "Métodos de pago"), pero este
   * selector de la pantalla de venta sigue pidiendo solo la version simple.
   */
  listar(): Observable<MetodoPago[]> {
    return this.http
      .get<RespuestaDe<'/metodos-pago', 'get'>>(urlApi(`/metodos-pago`), { params: { solo_activos: 1 } })
      .pipe(map((r) => r.data));
  }

  /** D27: guarda el orden del cobro del negocio (lista completa) y devuelve los activos ya ordenados. */
  ordenar(ids: number[]): Observable<MetodoPago[]> {
    const cuerpo: CuerpoDe<'/metodos-pago/orden', 'put'> = { metodos: ids };

    return this.http
      .put<RespuestaDe<'/metodos-pago/orden', 'put'>>(urlApi('/metodos-pago/orden'), cuerpo)
      .pipe(map((r) => r.data));
  }
}
