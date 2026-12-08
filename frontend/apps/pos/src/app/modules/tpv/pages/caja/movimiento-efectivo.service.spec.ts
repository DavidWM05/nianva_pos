import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MovimientoEfectivoService } from '@nianva/domain-tpv';
import { describe, expect, it } from 'vitest';

describe('MovimientoEfectivoService', () => {
  it('reintenta el registro con la llave del intento y la autorización de supervisor', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const servicio = TestBed.inject(MovimientoEfectivoService);
    const http = TestBed.inject(HttpTestingController);
    const datos = { tipo: 'retiro', monto: 100, motivo: 'A la bóveda' } as const;

    servicio.registrar(datos, 'llave-efectivo', 'token-supervisor').subscribe();
    const peticion = http.expectOne(({ url }) => url.endsWith('/caja/movimientos-efectivo'));
    expect(peticion.request.method).toBe('POST');
    expect(peticion.request.body).toEqual(datos);
    expect(peticion.request.headers.get('Idempotency-Key')).toBe('llave-efectivo');
    expect(peticion.request.headers.get('X-Autorizacion-Supervisor')).toBe('token-supervisor');
    peticion.flush({ data: { id: 'movimiento' } });
    http.verify();
  });
});
