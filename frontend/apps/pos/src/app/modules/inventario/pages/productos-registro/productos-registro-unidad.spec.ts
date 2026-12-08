import { HttpErrorResponse } from '@angular/common/http';
import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { ConfiguracionService } from '@nianva/domain-configuracion';
import { CompraService, Producto, ProductoService } from '@nianva/domain-inventario';
import { AuditLogSource, ToastService } from '@nianva/ui-shared';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_UNIDAD_MEDIDA } from '../../../../core/buscadores-entidad.tokens';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ProductosRegistroComponent } from './productos-registro.component';

// D5: con una sola variante, el formulario del producto deja elegir su unidad; se guarda en la
// variante solo si cambió.

/* eslint-disable @typescript-eslint/no-empty-function */
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver;
}
/* eslint-enable @typescript-eslint/no-empty-function */

const UNIDADES = [
  { id: 1, nombre: 'Pieza', abreviatura: 'pz' },
  { id: 2, nombre: 'Kilogramo', abreviatura: 'kg' },
];

function productoCon(variantes: Producto['variantes']): Producto {
  return {
    id: 5, nombre: 'Queso', descripcion: null, categoria: null, departamento: null, precio_compra: '90.00', precio_venta: '150.00',
    imagen_url: null, no_resurtible: false, sin_descuento: false, activo: true, variantes,
  };
}

const variante = (id: number, unidad: number | null) => ({ id, producto_id: 5, codigo_barras: null, activo: true, unidad_medida_id: unidad, stock: [] });

async function crear(producto: Producto) {
  const productoService = {
    obtener: vi.fn().mockReturnValue(of({ producto, permisos: { crear: true, editar: true, eliminar: true, compras_crear: false } })),
    categorias: vi.fn().mockReturnValue(of([])),
    departamentos: vi.fn().mockReturnValue(of([])),
    kardex: vi.fn().mockReturnValue(of([])),
    actualizar: vi.fn().mockReturnValue(of(producto)),
    actualizarVariante: vi.fn().mockReturnValue(of(variante(10, 2))),
  };
  const toast = { success: vi.fn(), error: vi.fn() };
  TestBed.resetTestingModule();
  await TestBed.configureTestingModule({
    imports: [ProductosRegistroComponent],
    deferBlockBehavior: DeferBlockBehavior.Manual,
    providers: [
      ...proveedoresDePantalla(),
      { provide: ProductoService, useValue: productoService },
      { provide: CompraService, useValue: { proveedores: vi.fn().mockReturnValue(of([])) } },
      { provide: ToastService, useValue: toast },
      { provide: ConfiguracionService, useValue: { publica: vi.fn().mockReturnValue(of({ codigo_barras_automatico: false, unidad_por_defecto: 'kg' })) } },
      { provide: BUSCADOR_UNIDAD_MEDIDA, useValue: { buscar: () => of(UNIDADES), obtener: (id: number) => of(UNIDADES.find((u) => u.id === id)) } },
      { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }), queryParamMap: convertToParamMap({}) } } },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(ProductosRegistroComponent);
  fixture.detectChanges();
  fixture.componentInstance['modo'].set('edicion');
  fixture.detectChanges();

  return { fixture, productoService, toast, el: fixture.nativeElement as HTMLElement };
}

const payload = { nombre: 'Queso' } as never;

describe('ProductosRegistroComponent · unidad de la variante única', () => {
  it('con una sola variante muestra su unidad y la guarda en la variante si cambió', async () => {
    const { fixture, productoService, el } = await crear(productoCon([variante(10, 1)]));

    expect(el.textContent).toContain('Unidad de medida');
    expect(fixture.componentInstance['unidadUnica'].value).toBe(1);
    fixture.componentInstance['unidadUnica'].setValue(2);
    fixture.componentInstance.onGuardar(payload);

    expect(productoService.actualizar).toHaveBeenCalled();
    expect(productoService.actualizarVariante).toHaveBeenCalledWith(10, { unidad_medida_id: 2 });
  });

  it('si la unidad no cambió, solo guarda el producto', async () => {
    const { fixture, productoService } = await crear(productoCon([variante(10, 1)]));

    fixture.componentInstance.onGuardar(payload);

    expect(productoService.actualizar).toHaveBeenCalled();
    expect(productoService.actualizarVariante).not.toHaveBeenCalled();
  });

  it('con varias variantes no ofrece la unidad en el formulario del producto', async () => {
    const { el } = await crear(productoCon([variante(10, 1), variante(11, 2)]));

    expect(el.textContent).not.toContain('Unidad de medida');
  });

  it('si la variante tiene movimientos, avisa con el mensaje del servidor', async () => {
    const { fixture, productoService, toast } = await crear(productoCon([variante(10, 1)]));
    productoService.actualizarVariante.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 422,
      error: { error_code: 'unidad_variante_con_movimientos', message: 'La variante ya tiene movimientos de inventario; su unidad de medida no se puede cambiar.' },
    })));

    fixture.componentInstance['unidadUnica'].setValue(2);
    fixture.componentInstance.onGuardar(payload);

    expect(toast.error).toHaveBeenCalledWith('La variante ya tiene movimientos de inventario; su unidad de medida no se puede cambiar.');
  });

  it('si la unidad se rechaza, no guarda el producto y sigue en edición', async () => {
    const { fixture, productoService } = await crear(productoCon([variante(10, 1)]));
    productoService.actualizarVariante.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 422,
      error: { error_code: 'unidad_variante_con_movimientos', message: 'La variante ya tiene movimientos de inventario; su unidad de medida no se puede cambiar.' },
    })));

    fixture.componentInstance['unidadUnica'].setValue(2);
    fixture.componentInstance.onGuardar(payload);

    expect(productoService.actualizarVariante).toHaveBeenCalledWith(10, { unidad_medida_id: 2 });
    expect(productoService.actualizar).not.toHaveBeenCalled();
    expect(fixture.componentInstance['modo']()).toBe('edicion');
  });

  it('si la unidad se guardó y el producto no, el aviso lo dice con el motivo', async () => {
    const { fixture, productoService, toast } = await crear(productoCon([variante(10, 1)]));
    productoService.actualizar.mockReturnValue(throwError(() => new HttpErrorResponse({
      status: 409,
      error: { error_code: 'producto_con_existencia_en_lotes', message: 'El producto tiene existencia en lotes.' },
    })));

    fixture.componentInstance['unidadUnica'].setValue(2);
    fixture.componentInstance.onGuardar(payload);

    expect(productoService.actualizarVariante.mock.invocationCallOrder[0]).toBeLessThan(productoService.actualizar.mock.invocationCallOrder[0]);
    expect(toast.error).toHaveBeenCalledWith('La unidad de medida se guardó, pero el producto no: El producto tiene existencia en lotes.');
    expect(fixture.componentInstance['modo']()).toBe('edicion');
  });

  it('si la unidad no cambió, hace un solo PUT', async () => {
    const { fixture, productoService } = await crear(productoCon([variante(10, 1)]));

    fixture.componentInstance.onGuardar(payload);

    expect(productoService.actualizar).toHaveBeenCalledTimes(1);
    expect(productoService.actualizarVariante).toHaveBeenCalledTimes(0);
  });
});
