import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { ImportacionCatalogoResource } from '@nianva/api-contrato';
import { opcionesIdempotencia, urlApi } from '@nianva/core-http';
import { map } from 'rxjs';

export type FormatoCatalogo = 'csv' | 'xlsx';
export type ModoImportacionCatalogo = 'crear' | 'actualizar';
export type DescargaCatalogo = 'plantilla' | 'exportacion';

@Injectable({ providedIn: 'root' })
export class ImportacionCatalogoService {
  private readonly http = inject(HttpClient);

  descargar(tipo: DescargaCatalogo, formato: FormatoCatalogo) {
    return this.http.get(urlApi('/productos/' + tipo), { params: { formato }, responseType: 'blob' });
  }

  previsualizar(archivo: File, modo: ModoImportacionCatalogo) {
    const cuerpo = new FormData();
    cuerpo.append('archivo', archivo);
    cuerpo.append('modo', modo);

    return this.http.post<{ data: ImportacionCatalogoResource }>(urlApi('/productos/importacion'), cuerpo)
      .pipe(map(({ data }) => data));
  }

  aplicar(id: string, llave: string) {
    return this.http.post<{ data: ImportacionCatalogoResource }>(
      urlApi('/productos/importacion/' + id + '/aplicar'), {}, opcionesIdempotencia(llave),
    ).pipe(map(({ data }) => data));
  }
}
