import { RespuestaDe, CuerpoDe, operations } from '@nianva/api-contrato';
import { ConsultaPagina, ERROR_EN_PANTALLA, urlApi, opcionesIdempotencia } from '@nianva/core-http';
import { HttpClient, HttpContext, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { GiftCard, GiftCardEmitirPayload } from './gift-card.types';

export type PagoRecarga = CuerpoDe<'/gift-cards/{giftCard}/recargar', 'post'>['pagos'][number];

export type FiltrosGiftCards = NonNullable<operations['giftCard.index']['parameters']['query']>;

export interface ConsultaGiftCards extends ConsultaPagina {
  filtros?: FiltrosGiftCards;
}

export interface GiftCardsPagina {
  data: GiftCard[];
  total: number;
  filtrosAplicados?: Record<string, unknown>;
  permisos?: Record<string, boolean>;
}

/**
 * GiftCardController::permisosDe() (backend) devuelve {crear, editar,
 * eliminar} pero el catalogo real de permisos de este modulo es
 * {ver, emitir, recargar, cancelar} (ver NucleoRolesPermisosSeeder) --
 * `gift_cards.crear/editar/eliminar` no existen como permiso sembrado, asi
 * que `meta.permisos.crear` da `false` SIEMPRE, incluso para admin. No se
 * usa ese campo para ocultar el boton de emitir/recargar/cancelar --
 * se muestran siempre y el 403 real del backend se ve como toast (mismo
 * criterio ya aplicado en Cotizaciones/Cliente).
 */
@Injectable({ providedIn: 'root' })
export class GiftCardService {
  private readonly http = inject(HttpClient);

  listar(evento: ConsultaGiftCards, busqueda: string): Observable<GiftCardsPagina> {
    const rows = evento.rows || 25;
    const page = Math.floor(evento.first / rows) + 1;

    let params = new HttpParams().set('page', page).set('rows', rows);

    if (evento.sortField) {
      params = params
        .set('sort_field', evento.sortField)
        .set('sort_order', evento.sortOrder === -1 ? 'desc' : 'asc');
    }
    if (busqueda.trim()) {
      params = params.set('q', busqueda.trim());
    }

    for (const [clave, valor] of Object.entries(evento.filtros ?? {})) {
      if (valor === null || valor === undefined) continue;
      params = params.set(clave, String(valor));
    }

    return this.http
      .get<RespuestaDe<'/gift-cards', 'get'>>(urlApi('/gift-cards'), { params })
      .pipe(map((r) => ({ data: r.data, total: r.meta.total, filtrosAplicados: r.meta.filtros_aplicados, permisos: r.meta.permisos })));
  }

  consultarSaldo(codigo: string): Observable<RespuestaDe<'/gift-cards/saldo', 'get'>['data']> {
    return this.http.get<RespuestaDe<'/gift-cards/saldo', 'get'>>(urlApi('/gift-cards/saldo'), {
      params: { codigo },
      context: new HttpContext().set(ERROR_EN_PANTALLA, true),
    }).pipe(map(({ data }) => data));
  }

  obtener(id: string): Observable<GiftCard> {
    return this.http
      .get<RespuestaDe<'/gift-cards/{giftCard}', 'get'>>(
        urlApi(`/gift-cards/${id}`),
      )
      .pipe(map((r) => r.data));
  }

  emitir(payload: GiftCardEmitirPayload, llaveIdempotencia?: string): Observable<GiftCard> {
    const cuerpo: CuerpoDe<'/gift-cards', 'post'> = payload;

    return this.http
      .post<RespuestaDe<'/gift-cards', 'post'>>(urlApi(`/gift-cards`), cuerpo, opcionesIdempotencia(llaveIdempotencia))
      .pipe(map((r) => r.data));
  }

  recargar(id: string, monto: number, pagos: PagoRecarga[], llaveIdempotencia?: string): Observable<GiftCard> {
    const cuerpo: CuerpoDe<'/gift-cards/{giftCard}/recargar', 'post'> = { monto, pagos };

    return this.http
      .post<RespuestaDe<'/gift-cards/{giftCard}/recargar', 'post'>>(
        urlApi(`/gift-cards/${id}/recargar`),
        cuerpo,
        opcionesIdempotencia(llaveIdempotencia),
      )
      .pipe(map((r) => r.data));
  }

  cancelar(id: string, llaveIdempotencia?: string): Observable<void> {
    return this.http
      .post<RespuestaDe<'/gift-cards/{giftCard}/cancelar', 'post'>>(
        urlApi(`/gift-cards/${id}/cancelar`),
        {},
        opcionesIdempotencia(llaveIdempotencia),
      )
      .pipe(map(() => undefined));
  }
}
