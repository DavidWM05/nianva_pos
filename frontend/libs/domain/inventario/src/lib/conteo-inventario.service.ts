import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { CapturarConteoRequest, ConteoInventarioResource, CrearConteoRequest, RevisionConteoResource } from '@nianva/api-contrato';
import { opcionesIdempotencia, urlApi } from '@nianva/core-http';
import { map } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ConteoInventarioService {
  private readonly http = inject(HttpClient);
  private readonly base = '/inventario/conteos';

  crear(cuerpo: CrearConteoRequest) {
    return this.http.post<{ data: ConteoInventarioResource }>(urlApi(this.base), cuerpo)
      .pipe(map(({ data }) => data));
  }

  obtener(id: string) {
    return this.http.get<{ data: ConteoInventarioResource }>(urlApi(this.base + '/' + id))
      .pipe(map(({ data }) => data));
  }

  revision(id: string) {
    return this.http.get<{ data: RevisionConteoResource }>(urlApi(this.base + '/' + id + '/revision'))
      .pipe(map(({ data }) => data));
  }

  capturar(id: string, cuerpo: CapturarConteoRequest) {
    return this.http.put<{ data: ConteoInventarioResource }>(urlApi(this.base + '/' + id + '/lineas'), cuerpo)
      .pipe(map(({ data }) => data));
  }

  ejecutar(id: string, accion: 'aplicar' | 'cancelar' | 'no-contados-a-cero', llave: string) {
    return this.http.post<{ data: ConteoInventarioResource }>(
      urlApi(this.base + '/' + id + '/' + accion), {}, accion === 'no-contados-a-cero' ? {} : opcionesIdempotencia(llave),
    ).pipe(map(({ data }) => data));
  }
}
