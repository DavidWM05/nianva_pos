import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { ToastService } from '@nianva/ui-shared';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { ConfiguracionService } from '@nianva/domain-configuracion';
import { ProductoService } from '@nianva/domain-inventario';
import { ProductosRegistroComponent } from './productos-registro.component';

describe('ProductosRegistroComponent', () => {
  let fixture: ComponentFixture<ProductosRegistroComponent>;
  let productoService: { crear: ReturnType<typeof vi.fn>; categorias: ReturnType<typeof vi.fn>; departamentos: ReturnType<typeof vi.fn> };
  let toastService: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn> };
  let router: Router;

  async function crearComponente(id?: string): Promise<void> {
    productoService = {
      crear: vi.fn().mockReturnValue(of({ id: 9, nombre: 'Playera' })),
      categorias: vi.fn().mockReturnValue(of([])),
      departamentos: vi.fn().mockReturnValue(of([])),
    };
    toastService = { success: vi.fn(), error: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [ProductosRegistroComponent],
      providers: [
        provideAnimationsAsync(),
        ...proveedoresDePantalla(),
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id === undefined ? {} : { id }) } } },
        { provide: ConfiguracionService, useValue: { publica: () => of({ codigo_barras_automatico: false }) } },
        { provide: ProductoService, useValue: { ...productoService, obtener: () => of({ producto: { id: 9, nombre: 'Playera' }, permisos: { editar: false } }) } },
        { provide: ToastService, useValue: toastService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ProductosRegistroComponent);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    fixture.detectChanges();
  }

  it('al guardar, crea el producto y navega a su detalle', async () => {
    await crearComponente();

    fixture.componentInstance.onGuardar({ nombre: 'Playera' });

    expect(productoService.crear).toHaveBeenCalledWith({ nombre: 'Playera' });
    expect(toastService.success).toHaveBeenCalledWith('Producto creado.');
    expect(router.navigate).toHaveBeenCalledWith(['/inventario/productos', 9]);
  });

  it('un error generico se reporta por toast, sin navegar', async () => {
    await crearComponente();
    productoService.crear.mockReturnValue(throwError(() => ({ status: 500 })));

    fixture.componentInstance.onGuardar({ nombre: 'Playera' });

    expect(toastService.error).toHaveBeenCalledWith('No se pudo crear el producto.');
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('sin :id arranca en edición; con :id arranca en lectura', async () => {
    await crearComponente();
    expect(fixture.componentInstance['modo']()).toBe('edicion');
    TestBed.resetTestingModule();
    await crearComponente('9');
    expect(fixture.componentInstance['modo']()).toBe('lectura');
  });
});
