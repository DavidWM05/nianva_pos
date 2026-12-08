import { TestBed } from '@angular/core/testing';
import { ProductoService } from '@nianva/domain-inventario';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { ALTA_RAPIDA_PRODUCTO } from '../../../core/alta-rapida/alta-rapida-producto.token';
import { CatalogoVentaComponent, PresentacionCatalogo } from './catalogo-venta.component';

// D4 (D15): una búsqueda del catálogo sin resultados ofrece dar de alta lo buscado, si el usuario
// puede crear productos.

const base: PresentacionCatalogo = {
  perfil_operativo: 'general', vista_catalogo: 'cuadricula', densidad: 'comoda',
  mostrar_imagenes: true, mostrar_sku: false, mostrar_existencias: true, atributos_visibles: [],
};

async function buscarSinResultados(disponible: boolean) {
  TestBed.configureTestingModule({
    providers: [
      { provide: ProductoService, useValue: {
        listar: vi.fn(() => of({ data: [], total: 0, permisos: { crear: false, editar: false, eliminar: false } })),
        categorias: () => of([]), departamentos: () => of([]),
      } },
      { provide: ALTA_RAPIDA_PRODUCTO, useValue: { disponible: () => disponible, abrir: vi.fn() } },
    ],
  });
  const fixture = TestBed.createComponent(CatalogoVentaComponent);
  fixture.componentRef.setInput('configuracion', base);
  fixture.detectChanges();
  const emitido = vi.fn();
  fixture.componentInstance.altaRapida.subscribe(emitido);
  const elemento = fixture.nativeElement as HTMLElement;
  const campo = elemento.querySelector<HTMLInputElement>('input[type="search"]');
  if (!campo) throw new Error('Sin búsqueda');
  campo.value = ' Agua mineral ';
  campo.dispatchEvent(new Event('input'));
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();

  const boton = Array.from(elemento.querySelectorAll('button')).find((b) => b.textContent?.includes('Dar de alta'));

  return { boton, emitido };
}

describe('Catálogo de venta · alta rápida', () => {
  it('sin resultados ofrece dar de alta lo buscado', async () => {
    const { boton, emitido } = await buscarSinResultados(true);

    expect(boton?.textContent?.trim()).toBe('Dar de alta «Agua mineral»');
    boton?.click();
    expect(emitido).toHaveBeenCalledWith('Agua mineral');
  });

  it('sin alta rápida disponible no lo ofrece', async () => {
    const { boton } = await buscarSinResultados(false);

    expect(boton).toBeUndefined();
  });
});
