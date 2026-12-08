import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { ProductoService, ProductosPagina } from '@nianva/domain-inventario';
import { ConfirmDialogService, ToastService } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { DescargarCatalogoService } from '../../importacion/descargar-catalogo.service';
import { ProductosListComponent } from './productos-list.component';

// D3: «Importar» sale con inventario.crear y «Exportar» con inventario.editar (incluye costos, D14);
// el usuario elige CSV o XLSX antes de exportar.

describe('ProductosListComponent · importar y exportar', () => {
  async function crear(permisos: ProductosPagina['permisos']) {
    const ejecutar = vi.fn();
    await TestBed.configureTestingModule({
      imports: [ProductosListComponent],
      providers: [
        provideRouter([]),
        provideAnimationsAsync(),
        ...proveedoresDePantalla(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({}), queryParamMap: convertToParamMap({}) } } },
        { provide: ProductoService, useValue: {
          listar: vi.fn(() => of({ data: [], total: 0, permisos })),
          categorias: vi.fn(() => of([])),
          departamentos: vi.fn(() => of([])),
        } },
        { provide: ConfirmDialogService, useValue: { confirm: vi.fn() } },
        { provide: ToastService, useValue: { success: vi.fn(), error: vi.fn() } },
        { provide: DescargarCatalogoService, useValue: { ejecutar } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ProductosListComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    return { fixture, el: fixture.nativeElement as HTMLElement, ejecutar };
  }

  function enlace(el: HTMLElement, texto: string) {
    return Array.from(el.querySelectorAll('a')).find((item) => item.textContent?.trim() === texto);
  }

  function boton(el: HTMLElement, texto: string) {
    return Array.from(el.querySelectorAll('button')).find((item) => item.textContent?.trim() === texto);
  }

  it('sin crear ni editar no ofrece importar ni exportar', async () => {
    const { el } = await crear({ crear: false, editar: false, eliminar: false });

    expect(enlace(el, 'Importar')).toBeUndefined();
    expect(boton(el, 'Exportar')).toBeUndefined();
  });

  it('con crear lleva al asistente de importación', async () => {
    const { el } = await crear({ crear: true, editar: false, eliminar: false });

    expect(enlace(el, 'Importar')?.getAttribute('href')).toBe('/inventario/importar');
    expect(boton(el, 'Exportar')).toBeUndefined();
  });

  it('con editar exporta en el formato elegido', async () => {
    const { fixture, el, ejecutar } = await crear({ crear: false, editar: true, eliminar: false });
    const formato = el.querySelector<HTMLSelectElement>('#formato-exportacion');
    if (!formato) throw new Error('Sin formato');
    formato.value = 'xlsx';
    formato.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    boton(el, 'Exportar')?.click();

    expect(ejecutar).toHaveBeenCalledWith('exportacion', 'xlsx', expect.anything(), expect.any(Function));
  });
});
