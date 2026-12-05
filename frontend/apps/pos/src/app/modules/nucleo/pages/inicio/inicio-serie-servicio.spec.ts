import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { InicioService } from '@nianva/domain-nucleo';

// UI-22 (UI19-I5): la serie de la gráfica del Inicio se pide por periodo al servidor.
describe('InicioService.serie', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('pide GET /inicio/serie con el periodo y devuelve los datos', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    let recibido: unknown;

    TestBed.inject(InicioService).serie('30d').subscribe((serie) => (recibido = serie));
    const solicitud = TestBed.inject(HttpTestingController).expectOne((req) => req.url.endsWith('/inicio/serie'));
    expect(solicitud.request.method).toBe('GET');
    expect(solicitud.request.params.get('periodo')).toBe('30d');
    const datos = { periodo: '30d', agrupacion: 'dia', desde: '2026-05-18', hasta: '2026-06-16', puntos: [] };
    solicitud.flush({ data: datos });

    expect(recibido).toEqual(datos);
  });
});
