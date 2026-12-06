import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { CuerpoDe, RespuestaDe } from '@nianva/api-contrato';
import { urlApi } from '@nianva/core-http';
import { map } from 'rxjs';

type RutaNegocio = '/configuracion/tpv';
type RutaTerminal = '/terminales/{terminal}/configuracion-tpv';
type RutaCopia = '/terminales/{terminal}/configuracion-tpv/copiar';

export type ConfiguracionTpv = RespuestaDe<RutaNegocio, 'get'>['data'] & { minutos_bloqueo?: number | null };
export type CambiosTpv = CuerpoDe<RutaTerminal, 'put'> & { minutos_bloqueo?: number | null };

@Injectable({ providedIn: 'root' })
export class ConfiguracionTpvService {
  private readonly http = inject(HttpClient);

  obtener(terminal: number | null) {
    return this.http.get<RespuestaDe<RutaNegocio, 'get'>>(this.url(terminal)).pipe(
      map(({ data }) => data),
    );
  }

  guardar(terminal: number | null, cambios: CambiosTpv) {
    return this.http.put<RespuestaDe<RutaTerminal, 'put'>>(this.url(terminal), cambios).pipe(
      map(({ data }) => data),
    );
  }

  restaurar(terminal: number) {
    return this.http.delete<void>(this.url(terminal));
  }

  copiar(terminal: number, origen: number) {
    const cuerpo: CuerpoDe<RutaCopia, 'post'> = { terminal_origen_id: origen };
    return this.http.post<RespuestaDe<RutaCopia, 'post'>>(this.url(terminal) + '/copiar', cuerpo).pipe(
      map(({ data }) => data),
    );
  }

  private url(terminal: number | null): string {
    return urlApi(terminal === null ? '/configuracion/tpv' : '/terminales/' + terminal + '/configuracion-tpv');
  }
}
