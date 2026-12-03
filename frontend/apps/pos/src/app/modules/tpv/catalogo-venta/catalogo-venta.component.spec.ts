import { TestBed } from '@angular/core/testing';
import { Producto, ProductoService, ProductosPagina } from '@nianva/domain-inventario';
import { Subject, of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { CatalogoVentaComponent, PresentacionCatalogo } from './catalogo-venta.component';

const pieza: Producto = {
  id: 7, nombre: 'Arandela', descripcion: null, precio_compra: '1.00', precio_venta: '3.50',
  imagen_url: '/imagen-firmada', no_resurtible: false, sin_descuento: false, activo: true, stock_total: '12.000',
};
const pagina = (...data: Producto[]): ProductosPagina => ({
  data, total: data.length, permisos: { crear: false, editar: false, eliminar: false },
});
const base: PresentacionCatalogo = {
  perfil_operativo: 'general', vista_catalogo: 'cuadricula', densidad: 'comoda',
  mostrar_imagenes: true, mostrar_sku: false, mostrar_existencias: true, atributos_visibles: [],
};
const perfiles = ['retail', 'tecnico', 'rapida', 'medida', 'general'] as const;
const vistas = ['cuadricula', 'lista', 'express'] as const;
const combinaciones = perfiles.flatMap((perfil) => vistas.map((vista) => ({ perfil, vista })));

function crear(configuracion: PresentacionCatalogo, listar = vi.fn().mockReturnValue(of(pagina(pieza)))) {
  TestBed.configureTestingModule({
    providers: [{ provide: ProductoService, useValue: { listar, categorias: () => of([]), departamentos: () => of([]) } }],
  });
  const fixture = TestBed.createComponent(CatalogoVentaComponent);
  fixture.componentRef.setInput('configuracion', configuracion);
  fixture.detectChanges();
  return { fixture, elemento: fixture.nativeElement as HTMLElement, listar };
}

describe('Catálogo adaptable de venta', () => {
  it.each(combinaciones)('muestra $vista con el perfil $perfil', ({ perfil, vista }) => {
    const { fixture, elemento, listar } = crear({ ...base, perfil_operativo: perfil, vista_catalogo: vista });
    expect(elemento.querySelector(`[data-vista="${vista}"]`)).not.toBeNull();
    if (vista === 'express') {
      expect(elemento.querySelector('img')).toBeNull();
      expect(listar).not.toHaveBeenCalled();
      return;
    }
    expect(elemento.querySelector('img')?.getAttribute('src')).toBe('/imagen-firmada');
    fixture.componentRef.setInput('configuracion', { ...base, perfil_operativo: perfil, vista_catalogo: vista, mostrar_imagenes: false });
    fixture.detectChanges();
    expect(elemento.querySelector('img')).toBeNull();
  });

  it('retira una imagen que falla y mantiene seleccionable el producto', () => {
    const { fixture, elemento } = crear(base);
    const seleccionar = vi.fn();
    fixture.componentInstance.seleccionado.subscribe(seleccionar);
    elemento.querySelector('img')?.dispatchEvent(new Event('error'));
    fixture.detectChanges();

    expect(elemento.querySelector('img')).toBeNull();
    [...elemento.querySelectorAll<HTMLElement>('[role="gridcell"]')].find((boton) => boton.textContent?.includes('Arandela'))?.click();
    expect(seleccionar).toHaveBeenCalledWith(7);
  });

  it('aplica q y nunca muestra una respuesta anterior a la búsqueda vigente', () => {
    const primera = new Subject<ProductosPagina>();
    const segunda = new Subject<ProductosPagina>();
    const listar = vi.fn().mockReturnValueOnce(primera).mockReturnValueOnce(segunda);
    const { fixture, elemento } = crear(base, listar);

    const busqueda = elemento.querySelector('input[type="search"]');
    expect(busqueda).toBeInstanceOf(HTMLInputElement);
    const control = busqueda as HTMLInputElement;
    control.value = 'Tornillo';
    control.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    segunda.next(pagina({ ...pieza, id: 8, nombre: 'Tornillo' }));
    primera.next(pagina(pieza));
    fixture.detectChanges();

    expect(listar).toHaveBeenLastCalledWith(expect.anything(), 'Tornillo');
    expect(elemento.textContent).toContain('Tornillo');
    expect(elemento.textContent).not.toContain('Arandela');
  });
});

describe('Navegación del catálogo por teclado', () => {
  function navegar(opcion: HTMLElement, tecla: string): void {
    opcion.dispatchEvent(new KeyboardEvent('keydown', { key: tecla, bubbles: true, cancelable: true }));
  }

  it.each(['lista', 'cuadricula'] as const)('conserva una parada y recuerda la opción activa en %s', (vista) => {
    const { fixture, elemento } = crear(
      { ...base, vista_catalogo: vista },
      vi.fn().mockReturnValue(of(pagina(pieza, { ...pieza, id: 8, nombre: 'Tuerca' }))),
    );
    const opciones = [...elemento.querySelectorAll<HTMLElement>('[role="gridcell"]')];
    expect(elemento.querySelector('[role="grid"]')?.getAttribute('aria-label')).toBe('Productos del catálogo');
    expect(opciones.map((opcion) => opcion.tabIndex)).toEqual([0, -1]);
    opciones[0].focus();
    navegar(opciones[0], 'End');
    fixture.detectChanges();
    expect(document.activeElement).toBe(opciones[1]);
    expect(opciones.map((opcion) => opcion.tabIndex)).toEqual([-1, 0]);
    opciones[1].blur();
    elemento.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')?.focus();
    expect(document.activeElement).toBe(opciones[1]);

    const elegir = vi.fn();
    fixture.componentInstance.seleccionado.subscribe(elegir);
    navegar(opciones[1], 'Enter');
    navegar(opciones[1], ' ');
    expect(elegir.mock.calls).toEqual([[8], [8]]);
    navegar(opciones[1], 'Home');
    expect(document.activeElement).toBe(opciones[0]);
  });

  it('en cuadrícula usa arriba y abajo para recorrer las filas visibles', () => {
    const { elemento } = crear(base, vi.fn().mockReturnValue(of(pagina(
      pieza, { ...pieza, id: 8 }, { ...pieza, id: 9 }, { ...pieza, id: 10 },
    ))));
    const opciones = [...elemento.querySelectorAll<HTMLElement>('[role="gridcell"]')];
    expect(opciones).toHaveLength(4);
    opciones.forEach((opcion, pos) => Object.defineProperty(opcion, 'offsetTop', { value: pos < 2 ? 0 : 56 }));
    opciones[1].focus();
    navegar(opciones[1], 'ArrowDown');
    expect(document.activeElement).toBe(opciones[3]);
    navegar(opciones[3], 'ArrowLeft');
    expect(document.activeElement).toBe(opciones[2]);
    navegar(opciones[2], 'ArrowUp');
    expect(document.activeElement).toBe(opciones[0]);
  });

  it('en express ofrece una parada que abre la búsqueda existente', () => {
    const { fixture, elemento, listar } = crear({ ...base, vista_catalogo: 'express' });
    const buscar = vi.fn();
    fixture.componentInstance.buscarEnExpress.subscribe(buscar);
    const opciones = [...elemento.querySelectorAll<HTMLElement>('[role="gridcell"]')];
    expect(opciones.map((opcion) => opcion.tabIndex)).toEqual([0]);
    navegar(opciones[0], 'Enter');
    expect(buscar).toHaveBeenCalledOnce();
    expect(listar).not.toHaveBeenCalled();
  });
});
