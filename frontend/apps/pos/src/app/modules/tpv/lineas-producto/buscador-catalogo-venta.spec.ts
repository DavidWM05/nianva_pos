import { TestBed } from '@angular/core/testing';
import { VentaService } from '@nianva/domain-tpv';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_PRESENTACION, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../core/buscadores-entidad.tokens';
import { PresentacionCatalogo } from '../catalogo-venta/catalogo-venta.component';
import { BuscadorLineaProductoComponent } from './buscador-linea-producto.component';

const variante = {
  id: 8, nombre: 'M', stock_actual: 8, codigo: '0008',
  atributos: [
    { atributo_id: 11, atributo: 'Talla', valor_id: 31, valor_nombre: 'Mediana' },
    { atributo_id: 12, atributo: 'Color', valor_id: 32, valor_nombre: 'Verde' },
  ],
};
const presentacion = { id: 17, nombre: 'Caja', factor: '2.000' };

function montar(variantes = [variante], presentaciones: (typeof presentacion)[] = []) {
  const resolverCodigo = vi.fn().mockReturnValue(of({
    variante_id: 8, presentacion_id: 17, producto_nombre: 'Camisa',
    presentacion_nombre: 'Caja', factor: '2.000', stock_actual: 8,
  }));
  TestBed.configureTestingModule({
    providers: [
      { provide: BUSCADOR_PRODUCTO, useValue: { obtener: () => of({ id: 7, nombre: 'Camisa' }) } },
      { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: () => of(variantes) } },
      { provide: BUSCADOR_PRESENTACION, useValue: { hijosDe: () => of(presentaciones) } },
      { provide: VentaService, useValue: { resolverCodigo } },
    ],
  });
  const fixture = TestBed.createComponent(BuscadorLineaProductoComponent);
  fixture.componentRef.setInput('presentacionesHabilitadas', true);
  fixture.detectChanges();
  const agregar = vi.fn();
  fixture.componentInstance.agregada.subscribe(agregar);
  return { fixture, componente: fixture.componentInstance, agregar, resolverCodigo };
}

describe('Selección en el catálogo del TPV', () => {
  it('agrega directamente un producto con una variante y sin presentaciones', () => {
    const { componente, agregar } = montar();
    componente.elegirDelCatalogo(7);

    expect(agregar).toHaveBeenCalledOnce();
    expect(agregar).toHaveBeenCalledWith(expect.objectContaining({ variante_id: 8, cantidad: 1 }));
  });

  it('con varias variantes conserva el selector y espera la elección del usuario', () => {
    const { fixture, componente, agregar } = montar([variante, { ...variante, id: 9, nombre: 'L' }]);
    componente.elegirDelCatalogo(7);
    fixture.detectChanges();

    expect(componente.varianteSeleccionadaId()).toBeNull();
    expect(fixture.nativeElement.querySelector('mat-select')).not.toBeNull();
    expect(agregar).not.toHaveBeenCalled();
  });

  it('con presentaciones abre el selector existente y solo muestra los atributos permitidos', () => {
    const { fixture, componente, agregar } = montar([variante], [presentacion]);
    fixture.componentRef.setInput('catalogo', {
      perfil_operativo: 'tecnico', vista_catalogo: 'lista', densidad: 'compacta',
      mostrar_imagenes: false, mostrar_sku: true, mostrar_existencias: true, atributos_visibles: [11],
    } satisfies PresentacionCatalogo);
    componente.elegirDelCatalogo(7);
    fixture.detectChanges();

    expect(componente.varianteSeleccionadaId()).toBe(8);
    expect(fixture.nativeElement.querySelector('nucleo-selector-presentacion')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('dl')?.textContent).toContain('Mediana');
    expect(fixture.nativeElement.querySelector('dl')?.textContent).not.toContain('Verde');
    expect(agregar).not.toHaveBeenCalled();
  });

  it('un código de presentación agrega la identificación exacta sin pasar por el selector', () => {
    const { componente, agregar, resolverCodigo } = montar();
    componente.escanearCodigo(' 0008 ');

    expect(resolverCodigo).toHaveBeenCalledWith('0008');
    expect(agregar).toHaveBeenCalledOnce();
    expect(agregar).toHaveBeenCalledWith(expect.objectContaining({ variante_id: 8, presentacion_id: 17, cantidad: 1 }));
    expect(componente.varianteSeleccionadaId()).toBeNull();
  });

  it.each(['cuadricula', 'lista', 'express'] as const)('el foco de búsqueda sigue disponible en %s', (vista) => {
    const { fixture, componente } = montar();
    fixture.componentRef.setInput('catalogo', {
      perfil_operativo: 'general', vista_catalogo: vista, densidad: 'comoda',
      mostrar_imagenes: false, mostrar_sku: false, mostrar_existencias: true, atributos_visibles: [],
    } satisfies PresentacionCatalogo);
    fixture.detectChanges();
    componente.focus();
    expect(fixture.nativeElement.querySelector('input[placeholder="Buscar producto por nombre..."]')).toBe(document.activeElement);
  });
});
