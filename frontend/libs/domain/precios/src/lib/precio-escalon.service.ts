import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { CuerpoDe, RespuestaDe } from '@nianva/api-contrato';
import { urlApi } from '@nianva/core-http';
import { map } from 'rxjs';

type RutaEscalones = '/producto-variantes/{variante}/escalones';
export type EscalonesPayload = CuerpoDe<RutaEscalones, 'put'>;
export type PrecioEscalon = RespuestaDe<RutaEscalones, 'get'>['data'][number];

@Injectable({ providedIn: 'root' })
export class PrecioEscalonService {
  private readonly http = inject(HttpClient);

  listar(variante: number) {
    return this.http.get<RespuestaDe<RutaEscalones, 'get'>>(
      urlApi(`/producto-variantes/${variante}/escalones`),
    ).pipe(map(respuesta => respuesta.data));
  }

  guardar(variante: number, cuerpo: EscalonesPayload) {
    return this.http.put<RespuestaDe<RutaEscalones, 'put'>>(
      urlApi(`/producto-variantes/${variante}/escalones`),
      cuerpo,
    ).pipe(map(respuesta => respuesta.data));
  }
}
