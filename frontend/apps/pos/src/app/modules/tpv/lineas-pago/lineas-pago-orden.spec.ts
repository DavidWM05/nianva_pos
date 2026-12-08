import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { MetodoPagoService } from '@nianva/domain-tpv';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { LineasPagoComponent } from './lineas-pago.component';

describe('LineasPagoComponent: orden de los métodos (D27)', () => {
  it('el cobro ofrece los métodos en el orden del negocio, no por nombre', async () => {
    const metodos = [
      { id: 3, nombre: 'Vales', tipo: 'otro' },
      { id: 1, nombre: 'Efectivo', tipo: 'efectivo' },
      { id: 2, nombre: 'Tarjeta', tipo: 'tarjeta' },
    ];
    await TestBed.configureTestingModule({
      imports: [LineasPagoComponent],
      providers: [provideAnimationsAsync(), { provide: MetodoPagoService, useValue: { listar: () => of(metodos) } }],
    }).compileComponents();

    const fixture = TestBed.createComponent(LineasPagoComponent);
    fixture.detectChanges();
    const opciones = (fixture.componentInstance as unknown as { opcionesMetodoPago: () => { label: string }[] }).opcionesMetodoPago();

    expect(opciones.map((opcion) => opcion.label)).toEqual(['Vales', 'Efectivo', 'Tarjeta']);
  });
});
