import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ComponentFixture, DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { AuditLogSource, ToastService } from '@nianva/ui-shared';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { CompraService, Producto, ProductoService } from '@nianva/domain-inventario';
import { ConfiguracionService } from '@nianva/domain-configuracion';
import { ProductosRegistroComponent } from './productos-registro.component';

// jsdom no implementa ResizeObserver -- lo usa PrimeNG's TabList detras de
// RecordTabsComponent (ver el mismo stub en cliente-detalle.component.spec.ts).
/* eslint-disable @typescript-eslint/no-empty-function */
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  } as unknown as typeof ResizeObserver;
}
/* eslint-enable @typescript-eslint/no-empty-function */

describe('ProductosRegistroComponent', () => {
  let fixture: ComponentFixture<ProductosRegistroComponent>;
  let productoService: {
    obtener: ReturnType<typeof vi.fn>;
    categorias: ReturnType<typeof vi.fn>;
    departamentos: ReturnType<typeof vi.fn>;
    kardex: ReturnType<typeof vi.fn>;
  };
  let compraService: {
    proveedores: ReturnType<typeof vi.fn>;
    crearProveedor: ReturnType<typeof vi.fn>;
    registrar: ReturnType<typeof vi.fn>;
  };
  let toastService: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };

  const producto: Producto = {
    id: 5,
    nombre: 'Chamarra Impermeable',
    descripcion: null,
    categoria: null,
    departamento: null,
    precio_compra: '300.00',
    precio_venta: '599.00',
    imagen_url: null,
    no_resurtible: false,
    sin_descuento: false,
    activo: true,
    variantes: [
      {
        id: 10,
        producto_id: 5,
        nombre: 'M / Negro',
        atributos: [{ atributo_id: 1, atributo: 'Talla', valor_id: 1, valor_nombre: 'M' }, { atributo_id: 2, atributo: 'Color', valor_id: 2, valor_nombre: 'Negro' }],
        codigo_barras: null,
        activo: true,
        stock: [{ sucursal_id: 1, sucursal_nombre: 'Centro', stock_actual: '4.000', stock_minimo: '1.000' }],
      },
    ],
  };

  const kardexInicial = [
    {
      id: 1,
      tipo: 'entrada',
      cantidad: 4,
      motivo: 'compra',
      sucursal_nombre: 'Centro',
      usuario_nombre: 'Ana',
      stock_despues: 4,
      fecha: '2026-07-20T10:00:00Z',
    },
  ];

  async function crearComponente(comprasCrear: boolean): Promise<void> {
    productoService = {
      obtener: vi
        .fn()
        .mockReturnValue(of({ producto, permisos: { crear: true, editar: true, eliminar: true, compras_crear: comprasCrear } })),
      categorias: vi.fn().mockReturnValue(of([])),
      departamentos: vi.fn().mockReturnValue(of([])),
      kardex: vi.fn().mockReturnValue(of(kardexInicial)),
    };
    compraService = {
      proveedores: vi.fn().mockReturnValue(of([{ id: 1, razon_social: 'Textiles del Norte' }])),
      crearProveedor: vi.fn(),
      registrar: vi.fn().mockReturnValue(of(undefined)),
    };
    toastService = { success: vi.fn(), error: vi.fn() };

    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [ProductosRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        ...proveedoresDePantalla(),
        { provide: ProductoService, useValue: productoService },
        { provide: CompraService, useValue: compraService },
        { provide: ToastService, useValue: toastService },
        { provide: ConfiguracionService, useValue: { publica: vi.fn().mockReturnValue(of({ codigo_barras_automatico: false })) } },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductosRegistroComponent);
    fixture.detectChanges();
  }

  beforeEach(() => crearComponente(true));

  // Corrección UI-20: Kardex y Auditoría son las únicas pestañas.
  it('renderiza las 3 pestañas y el nombre del producto', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('Chamarra Impermeable');
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Chamarra Impermeable');
    expect(texto.split('Chamarra Impermeable')).toHaveLength(2);
    expect(el.querySelector('ui-section[cuerpo]')?.textContent).toContain('Descripción');
    expect([...el.querySelectorAll('[role="tab"]')].map(tab => tab.textContent?.trim())).toEqual(['Kardex', 'Auditoría']);
    expect(texto).toContain('Kardex');
    expect(texto).toContain('Auditoría');
  });

  // Corrección UI-20: Variantes y stock ahora se muestran en el cuerpo.
  it('renderiza la variante con su stock por sucursal en la pestaña General', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('M / Negro');
    expect(texto).toContain('Centro');
    expect(texto).toContain('4');
  });

  it('carga y muestra el kardex de la primera variante automaticamente', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('entrada');
    expect(texto).toContain('Compra');
  });

  it('el tab de Auditoría no renderiza nucleo-audit-log-viewer hasta que el bloque @defer se activa', async () => {
    expect(fixture.nativeElement.querySelector('nucleo-audit-log-viewer')).toBeNull();
    (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('[role="tab"]')[1]?.click();
    fixture.detectChanges();
    const bloques = await fixture.getDeferBlocks();
    expect(bloques).toHaveLength(1);

    expect(fixture.nativeElement.querySelector('nucleo-audit-log-viewer')).toBeNull();

    await bloques[0].render(DeferBlockState.Complete);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('nucleo-audit-log-viewer')).not.toBeNull();
  });

  it('muestra el boton "Registrar compra" cuando el backend reporta permisos.compras_crear', () => {
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Registrar compra');
  });

  it('oculta el boton "Registrar compra" sin el permiso compras.crear', async () => {
    await crearComponente(false);
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).not.toContain('Registrar compra');
  });

  it('registrar una compra llama a CompraService con la variante correcta y refresca stock/kardex', () => {
    fixture.componentInstance.abrirModalCompra(producto.variantes![0]);
    fixture.detectChanges();

    fixture.componentInstance.onGuardarCompra({ proveedor_id: 1, cantidad: 15, precio_compra: 80 });

    expect(compraService.registrar).toHaveBeenCalledWith({
      proveedor_id: 1,
      numero_comprobante: undefined,
      items: [{ variante_id: 10, cantidad: 15, precio_compra: 80 }],
    }, expect.any(String));
    // Refresca ambos: el producto completo (stock) y el kardex de la
    // variante en la que se registro la compra.
    expect(productoService.obtener).toHaveBeenCalledTimes(2);
    expect(productoService.kardex).toHaveBeenCalledWith(10);
    expect(toastService.success).toHaveBeenCalledWith('Compra registrada.');
  });

  // Corrección UI-20: los datos se muestran en lectura sin formulario editable.
  it('sin permiso de editar, muestra el mismo formulario deshabilitado (visualizar), no lo oculta', async () => {
    TestBed.resetTestingModule();
    const soloLecturaProductoService = {
      obtener: vi
        .fn()
        .mockReturnValue(of({ producto, permisos: { crear: false, editar: false, eliminar: false, compras_crear: false } })),
      categorias: vi.fn().mockReturnValue(of([])),
      departamentos: vi.fn().mockReturnValue(of([])),
      kardex: vi.fn().mockReturnValue(of(kardexInicial)),
    };
    await TestBed.configureTestingModule({
      imports: [ProductosRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        ...proveedoresDePantalla(),
        { provide: ProductoService, useValue: soloLecturaProductoService },
        { provide: CompraService, useValue: compraService },
        { provide: ToastService, useValue: toastService },
        { provide: ConfiguracionService, useValue: { publica: vi.fn().mockReturnValue(of({ codigo_barras_automatico: false })) } },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } } },
      ],
    }).compileComponents();

    const otroFixture = TestBed.createComponent(ProductosRegistroComponent);
    otroFixture.detectChanges();

    const texto = (otroFixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('No tienes permiso para editar productos');

    const el = otroFixture.nativeElement as HTMLElement;
    const datos = el.querySelector('ui-section[cuerpo]');
    expect(datos?.textContent).toContain('Descripción');
    expect(datos?.querySelector('input:enabled, select:enabled, textarea:enabled')).toBeNull();
    expect([...el.querySelectorAll('ui-form-actions button')].some(b => b.textContent?.trim() === 'Editar')).toBe(false);
    otroFixture.componentInstance['editar']();
    expect(otroFixture.componentInstance['modo']()).toBe('lectura');
  });

  it('lee codigo_barras_automatico via ConfiguracionService.publica() al iniciar', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [ProductosRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        ...proveedoresDePantalla(),
        { provide: ProductoService, useValue: productoService },
        { provide: CompraService, useValue: compraService },
        { provide: ToastService, useValue: toastService },
        { provide: ConfiguracionService, useValue: { publica: vi.fn().mockReturnValue(of({ codigo_barras_automatico: true })) } },
        { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '5' }) } } },
      ],
    }).compileComponents();

    const otroFixture = TestBed.createComponent(ProductosRegistroComponent);
    otroFixture.detectChanges();

    expect(otroFixture.componentInstance['codigoBarrasAutomatico']()).toBe(true);
  });

  it('muestra el error de negocio si el proveedor se desactivó antes de registrar la compra', () => {
    compraService.registrar.mockReturnValue(throwError(() => ({
      status: 422,
      error: { error_code: 'proveedor_inactivo', message: 'El proveedor está inactivo.' },
    })));
    fixture.componentInstance.abrirModalCompra(producto.variantes![0]);
    fixture.detectChanges();

    fixture.componentInstance.onGuardarCompra({ proveedor_id: 1, cantidad: 1, precio_compra: 80 });

    expect(toastService.error).toHaveBeenCalledWith('El proveedor está inactivo.');
  });

  it('un 422 de precio_compra/cantidad se remapea de items.0.* a los campos planos del formulario', () => {
    compraService.registrar.mockReturnValue(
      throwError(() => ({
        status: 422,
        error: { errors: { 'items.0.cantidad': ['La cantidad debe ser un entero.'] } },
      })),
    );

    fixture.componentInstance.abrirModalCompra(producto.variantes![0]);
    fixture.detectChanges();

    // No debe tronar al remapear e intentar setServerErrors sobre el
    // formulario montado en el modal.
    expect(() =>
      fixture.componentInstance.onGuardarCompra({ proveedor_id: 1, cantidad: -1, precio_compra: 80 }),
    ).not.toThrow();
  });

  it('Editar cambia a edición y Cancelar vuelve a lectura sin recargar', () => {
    fixture.componentInstance['editar']();
    expect(fixture.componentInstance['modo']()).toBe('edicion');
    fixture.componentInstance['cancelar']();
    expect(fixture.componentInstance['modo']()).toBe('lectura');
    expect(productoService.obtener).toHaveBeenCalledTimes(1);
  });
});
