import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { ApartadoService } from '@nianva/domain-apartados';
import { MetodoPagoService, VentaService } from '@nianva/domain-tpv';
import { ToastService } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_CLIENTE, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../../core/buscadores-entidad.tokens';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ApartadosRegistroComponent } from './apartados-registro.component';

describe('caracterizacion de ApartadosRegistroComponent', () => {
  it('mantiene el payload de items, vencimiento y notas al crear', async () => {
    const apartadoService = { crear: vi.fn().mockReturnValue(of({ id: '01J00000000000000000000042' })) };
    await TestBed.configureTestingModule({
      imports: [ApartadosRegistroComponent],
      providers: [
        ...proveedoresDePantalla(),
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: ApartadoService, useValue: apartadoService },
        { provide: VentaService, useValue: { cotizar: vi.fn().mockReturnValue(of({ items: [], subtotal: 0 })) } },
        { provide: MetodoPagoService, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: BUSCADOR_CLIENTE, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: BUSCADOR_PRODUCTO, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() } },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([])) } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({}), queryParamMap: convertToParamMap({}) } } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(ApartadosRegistroComponent);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    fixture.detectChanges();

    fixture.componentInstance['clienteId'].set('01J00000000000000000000009');
    fixture.componentInstance.onLineasCambio({
      items: [
        { variante_id: 5, cantidad: 2 },
        { variante_id: 6, presentacion_id: 8, cantidad: 1 },
      ],
      subtotal: 300,
    });
    fixture.componentInstance['fechaVencimiento'].set(new Date('2026-08-15T00:00:00Z'));
    fixture.componentInstance['notas'].set('Entregar por la tarde');
    fixture.componentInstance.crearApartado();

    expect(apartadoService.crear).toHaveBeenCalledWith(
      {
        cliente_id: '01J00000000000000000000009',
        items: [
          { variante_id: 5, cantidad: 2 },
          { variante_id: 6, presentacion_id: 8, cantidad: 1 },
        ],
        fecha_vencimiento: '2026-08-15',
        notas: 'Entregar por la tarde',
      },
      expect.any(String),
    );
  });
});
