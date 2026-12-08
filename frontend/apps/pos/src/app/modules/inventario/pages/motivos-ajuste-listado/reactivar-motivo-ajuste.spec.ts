import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { MotivoAjusteService } from '@nianva/domain-inventario';
import { describe, expect, it } from 'vitest';

describe('MotivoAjusteService.reactivar', () => {
  it('D28: reactiva con el PUT del maestro y activo en true, sin cambiar nombre ni tipo', () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    const http = TestBed.inject(HttpTestingController);
    let activo: boolean | undefined;

    TestBed.inject(MotivoAjusteService)
      .reactivar({ id: 7, nombre: 'Caducado', tipo: 'merma', activo: false })
      .subscribe((motivo) => (activo = motivo.activo));

    const peticion = http.expectOne((p) => p.url.endsWith('/inventario/motivos-ajuste/7'));
    expect(peticion.request.method).toBe('PUT');
    expect(peticion.request.body).toEqual({ nombre: 'Caducado', tipo: 'merma', activo: true });
    peticion.flush({ data: { id: 7, nombre: 'Caducado', tipo: 'merma', activo: true } });
    expect(activo).toBe(true);
    http.verify();
  });
});
