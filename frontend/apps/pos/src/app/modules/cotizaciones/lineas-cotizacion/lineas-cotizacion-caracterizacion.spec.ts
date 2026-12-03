import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { VentaService } from '@nianva/domain-tpv';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../core/buscadores-entidad.tokens';
import { LineasCotizacionCambio, LineasCotizacionComponent } from './lineas-cotizacion.component';

describe('caracterizacion de LineasCotizacionComponent', () => {
  it('mantiene precio y descuento editados en el payload final', async () => {
    await TestBed.configureTestingModule({
      imports: [LineasCotizacionComponent],
      providers: [
        provideAnimationsAsync(),
        {
          provide: VentaService,
          useValue: {
            cotizar: vi.fn().mockReturnValue(
              of({ items: [{ variante_id: 5, cantidad: 2, precio_unitario: 100, descuento_aplicado: 10, subtotal: 190 }], subtotal: 190 }),
            ),
          },
        },
        { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn().mockReturnValue(of({ id: 1, nombre: 'Playera' })) } },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([{ id: 5, nombre: 'M / Rojo' }])) } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(LineasCotizacionComponent);
    const cambios: LineasCotizacionCambio[] = [];
    fixture.componentInstance.cambio.subscribe((cambio) => cambios.push(cambio));
    fixture.detectChanges();

    fixture.componentInstance.onProductoSeleccionado(1);
    fixture.componentInstance.onVarianteSeleccionada(5);
    fixture.componentInstance['cantidadNueva'].set(2);
    fixture.componentInstance.agregarLinea();
    fixture.componentInstance.actualizarPrecio(0, 150);
    fixture.componentInstance.actualizarDescuento(0, 25);

    expect(cambios.at(-1)).toEqual({
      items: [{ variante_id: 5, cantidad: 2, precio_unitario: 150, descuento: 25 }],
      subtotal: 275,
    });
  });
});
