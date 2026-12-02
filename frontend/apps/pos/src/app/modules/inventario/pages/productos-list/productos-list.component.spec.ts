import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter, Router } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ConfirmDialogService, ToastService } from '@nianva/ui-shared';
import { Subject, of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { Producto, ProductoService, ProductosPagina } from '@nianva/domain-inventario';
import { ProductosListComponent } from './productos-list.component';

describe('ProductosListComponent', () => {
  let fixture: ComponentFixture<ProductosListComponent>;
  let productoService: { listar: ReturnType<typeof vi.fn>; categorias: ReturnType<typeof vi.fn>; departamentos: ReturnType<typeof vi.fn> };

  const productos: Producto[] = [
    {
      id: 1,
      nombre: 'Playera Básica',
      descripcion: null,
      categoria: { id: 1, nombre: 'Playeras' },
      departamento: null,
      precio_compra: '80.00',
      precio_venta: '150.00',
      imagen_url: null,
      no_resurtible: false,
      sin_descuento: false,
      activo: true,
      stock_total: '23.000',
    },
    {
      id: 2,
      nombre: 'Pantalón Cargo',
      descripcion: null,
      categoria: null,
      departamento: null,
      precio_compra: '200.00',
      precio_venta: '399.00',
      imagen_url: null,
      no_resurtible: false,
      sin_descuento: false,
      activo: false,
      stock_total: '0.000',
    },
  ];

  function paginaCon(permisos: ProductosPagina['permisos']): ProductosPagina {
    return { data: productos, total: productos.length, permisos };
  }

  async function crearComponente(
    permisos: ProductosPagina['permisos'],
    query: Record<string, string> = {},
  ): Promise<void> {
    productoService = {
      listar: vi.fn().mockReturnValue(of(paginaCon(permisos))),
      categorias: vi.fn().mockReturnValue(of([])),
      departamentos: vi.fn().mockReturnValue(of([])),
    };

    await TestBed.configureTestingModule({
      imports: [ProductosListComponent],
      providers: [
        provideRouter([]),
        provideAnimationsAsync(),
        ...proveedoresDePantalla(),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({}),
              queryParamMap: convertToParamMap(query),
            },
          },
        },
        { provide: ProductoService, useValue: productoService },
        { provide: ConfirmDialogService, useValue: { confirm: vi.fn() } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductosListComponent);
    const router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  }

  it('renderiza los productos con su columna de stock total', async () => {
    await crearComponente({ crear: true, editar: true, eliminar: true });

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Playera Básica');
    expect(texto).toContain('Playeras');
    expect(texto).toContain('23');
    expect(texto).toContain('Pantalón Cargo');
    expect(texto).toContain('0');
  });

  it('"Nuevo producto" navega a la vista dedicada, no abre un modal', async () => {
    await crearComponente({ crear: true, editar: true, eliminar: true });

    const router = TestBed.inject(Router);
    router.resetConfig([{ path: 'inventario/productos/nuevo', children: [] }, { path: '**', children: [] }]);
    const elemento: HTMLElement = fixture.nativeElement;
    const boton = elemento.querySelector<HTMLButtonElement>('ui-btn-crear button');
    expect(boton).not.toBeNull();
    boton?.click();
    await fixture.whenStable();
    expect(router.url).toBe('/inventario/productos/nuevo');
    expect(elemento.querySelector('ui-modal')).toBeNull();
  });

  it('oculta "Nuevo producto" sin el permiso inventario.crear', async () => {
    await crearComponente({ crear: false, editar: true, eliminar: true });

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).not.toContain('Nuevo producto');
  });

  it('sin el permiso inventario.editar, ninguna fila muestra el boton de editar', async () => {
    await crearComponente({ crear: true, editar: false, eliminar: true });

    const botones = (fixture.nativeElement as HTMLElement).querySelectorAll('[aria-label="Editar"]');
    expect(botones.length).toBe(0);
  });

  it('sin el permiso inventario.eliminar, ninguna fila muestra el boton de desactivar', async () => {
    await crearComponente({ crear: true, editar: true, eliminar: false });

    const botones = (fixture.nativeElement as HTMLElement).querySelectorAll('[aria-label="Desactivar"]');
    expect(botones.length).toBe(0);
  });

  it('envia los filtros de Productos al servicio y al evento del listado', async () => {
    await crearComponente({ crear: true, editar: true, eliminar: true });

    fixture.componentInstance.onEstadoCambio('0');
    fixture.componentInstance.onCategoriaSeleccionada(3);
    fixture.componentInstance.onDepartamentoSeleccionado(4);
    fixture.componentInstance.onPrecioCambio({ desde: 10, hasta: 20 });
    fixture.componentInstance.onExistenciaCambio('agotados');
    fixture.componentInstance.onOrdenCambio({ campo: 'created_at', direccion: 'desc' });

    const [evento] = productoService.listar.mock.calls.at(-1) as [Record<string, unknown>, string];
    expect(evento['filtros']).toEqual({
      filtro_activo: '0',
      filtro_categoria_id: 3,
      filtro_departamento_id: 4,
      filtro_precio_venta_min: 10,
      filtro_precio_venta_max: 20,
      filtro_agotados: true,
    });
    expect(evento['sortField']).toBe('created_at');
    expect(evento['sortOrder']).toBe(-1);
  });

  it('restaura q, estado, relacion y orden desde la URL al entrar', async () => {
    await crearComponente(
      { crear: true, editar: true, eliminar: true },
      {
        q: 'café',
        filtro_activo: '0',
        filtro_categoria_id: '3',
        sort_field: 'created_at',
        sort_order: 'desc',
      },
    );

    const [evento, busqueda] = productoService.listar.mock.calls[0] as [Record<string, unknown>, string];
    expect(busqueda).toBe('café');
    expect(evento['sortField']).toBe('created_at');
    expect(evento['sortOrder']).toBe(-1);
    expect(evento['filtros']).toEqual(expect.objectContaining({
      filtro_activo: '0',
      filtro_categoria_id: 3,
    }));
  });
  it('no deja que una respuesta anterior pise a la ultima carga', async () => {
    await crearComponente({ crear: true, editar: true, eliminar: true });
    const anterior = new Subject<ProductosPagina>();
    const ultima = new Subject<ProductosPagina>();
    productoService.listar
      .mockReturnValueOnce(anterior.asObservable())
      .mockReturnValueOnce(ultima.asObservable());

    fixture.componentInstance.onEstadoCambio('0');
    fixture.componentInstance.onEstadoCambio('1');
    ultima.next({ data: [productos[0]], total: 1, permisos: { crear: true, editar: true, eliminar: true } });
    ultima.complete();
    anterior.next(paginaCon({ crear: true, editar: true, eliminar: true }));
    anterior.complete();
    fixture.detectChanges();

    expect(fixture.componentInstance['productos']()).toEqual([productos[0]]);
  });

});
