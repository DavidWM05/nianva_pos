import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import { MetodoPagoService } from '@nianva/domain-tpv';

describe('MetodoPagoService.ordenar (D27)', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('manda la lista completa en orden y devuelve los métodos ya ordenados', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    let recibidos: { id: number }[] = [];

    TestBed.inject(MetodoPagoService).ordenar([3, 1]).subscribe((metodos) => (recibidos = metodos));
    const peticion = TestBed.inject(HttpTestingController).expectOne((r) => r.url.endsWith('/metodos-pago/orden'));
    peticion.flush({ data: [{ id: 3, nombre: 'Vales', tipo: 'otro' }, { id: 1, nombre: 'Efectivo', tipo: 'efectivo' }] });

    expect(peticion.request.method).toBe('PUT');
    expect(peticion.request.body).toEqual({ metodos: [3, 1] });
    expect(recibidos.map((metodo) => metodo.id)).toEqual([3, 1]);
  });
});
