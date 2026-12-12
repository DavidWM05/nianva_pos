import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ERROR_EN_PANTALLA } from '@nianva/core-http';
import { CajaService } from '@nianva/domain-tpv';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('CajaService error en pantalla', () => {
  let servicio: CajaService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    servicio = TestBed.inject(CajaService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('marca la peticion cuando la pantalla la maneja', () => {
    servicio.actual({ errorEnPantalla: true }).subscribe();
    const peticion = http.expectOne((req) => req.url.endsWith('/caja/actual'));
    expect(peticion.request.context.get(ERROR_EN_PANTALLA)).toBe(true);
    peticion.flush({ data: null, meta: { resumen: null, permisos: {} } });
  });

  it('no marca la peticion por defecto', () => {
    servicio.actual().subscribe();
    const peticion = http.expectOne((req) => req.url.endsWith('/caja/actual'));
    expect(peticion.request.context.get(ERROR_EN_PANTALLA)).toBe(false);
    peticion.flush({ data: null, meta: { resumen: null, permisos: {} } });
  });
});
