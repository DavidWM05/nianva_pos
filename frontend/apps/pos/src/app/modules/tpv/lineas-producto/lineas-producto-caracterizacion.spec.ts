import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { VentaService } from '@nianva/domain-tpv';
import { PantallaService } from '@nianva/ui-layout';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../core/buscadores-entidad.tokens';
import { LineasProductoCambio, LineasProductoComponent } from './lineas-producto.component';

describe('caracterizacion de LineasProductoComponent', () => {
  let fixture: ComponentFixture<LineasProductoComponent>;
  let ventaService: {
    cotizar: ReturnType<typeof vi.fn>;
    resolverCodigo: ReturnType<typeof vi.fn>;
  };

  async function crear(ancha = true): Promise<void> {
    ventaService = {
      cotizar: vi.fn().mockReturnValue(of({ items: [], subtotal: 0 })),
      resolverCodigo: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [LineasProductoComponent],
      providers: [
        provideAnimationsAsync(),
        { provide: PantallaService, useValue: { angosta: signal(!ancha) } },
        { provide: VentaService, useValue: ventaService },
        {
          provide: BUSCADOR_PRODUCTO,
          useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn().mockReturnValue(of({ id: 1, nombre: 'Playera' })) },
        },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([{ id: 5, nombre: 'M / Rojo' }])) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(LineasProductoComponent);
    fixture.componentRef.setInput('presentacionesHabilitadas', true);
    fixture.detectChanges();
  }

  it('mantiene el payload de una linea sin presentacion y lo cotiza sin contexto', async () => {
    await crear();
    const cambios: LineasProductoCambio[] = [];
    fixture.componentInstance.cambio.subscribe((cambio) => cambios.push(cambio));

    fixture.componentInstance.onProductoSeleccionado(1);
    fixture.componentInstance.onVarianteSeleccionada(5);
    fixture.componentInstance['cantidadNueva'].set(2);
    fixture.componentInstance.agregarLinea();

    expect(ventaService.cotizar).toHaveBeenLastCalledWith([{ variante_id: 5, cantidad: 2 }]);
    expect(cambios.at(-1)).toEqual({ items: [{ variante_id: 5, cantidad: 2 }], subtotal: 0 });
  });

  it('mantiene presentacion_id solo cuando la linea eligio una presentacion', async () => {
    await crear();
    fixture.componentInstance.onProductoSeleccionado(1);
    fixture.componentInstance.onVarianteSeleccionada(5);
    fixture.componentInstance['presentacionSeleccionada'].set({ id: 8, nombre: 'Caja', factor: '12.000' });
    fixture.componentInstance['cantidadNueva'].set(3);
    fixture.componentInstance.agregarLinea();

    expect(ventaService.cotizar).toHaveBeenLastCalledWith([{ variante_id: 5, presentacion_id: 8, cantidad: 3 }]);
  });

  it('mantiene cantidad y contexto de precio al editar y quitar lineas', async () => {
    await crear();
    fixture.componentRef.setInput('clienteId', '01J00000000000000000000009');
    fixture.componentRef.setInput('listaPrecioId', 4);

    fixture.componentInstance.onProductoSeleccionado(1);
    fixture.componentInstance.onVarianteSeleccionada(5);
    fixture.componentInstance.agregarLinea();
    const cambios: LineasProductoCambio[] = [];
    fixture.componentInstance.cambio.subscribe((cambio) => cambios.push(cambio));
    fixture.componentInstance.cambiarCantidad(0, 4);

    expect(ventaService.cotizar).toHaveBeenLastCalledWith([{ variante_id: 5, cantidad: 4 }], {
      cliente_id: '01J00000000000000000000009',
      lista_precio_id: 4,
    });

    fixture.componentInstance.quitarLinea(0);
    expect(cambios.at(-1)).toEqual({ items: [], subtotal: 0 });
  });

  it('mantiene la linea que agrega el escaner con su presentacion y stock disponible', async () => {
    await crear();
    ventaService.resolverCodigo.mockReturnValue(
      of({ variante_id: 5, presentacion_id: 8, producto_nombre: 'Agua', presentacion_nombre: 'Caja', stock_actual: 24, factor: '12.000' }),
    );

    fixture.componentInstance.escanearCodigo('750000000001');

    expect(ventaService.cotizar).toHaveBeenLastCalledWith([
      { variante_id: 5, presentacion_id: 8, cantidad: 1 },
    ]);
  });
});
