import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { VentaService } from '@nianva/domain-tpv';
import { SesionActualService } from '@nianva/domain-sesion';
import { Observable, of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { PruebaEtiquetaBasculaComponent } from './prueba-etiqueta-bascula.component';

// D5 (D20): prueba en vivo. Se pega un código y se ve qué producto y qué cantidad resultan, con lo
// que el servidor tiene guardado (lo mismo que leerá el TPV).

function crear(respuesta: Observable<unknown>, puedeVender = true) {
  const resolverCodigo = vi.fn(() => respuesta);
  TestBed.configureTestingModule({
    providers: [
      { provide: VentaService, useValue: { resolverCodigo } },
      { provide: SesionActualService, useValue: { visible: (permiso: string) => permiso !== 'ventas.crear' || puedeVender } },
    ],
  });
  const fixture = TestBed.createComponent(PruebaEtiquetaBasculaComponent);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const probar = (codigo: string) => {
    const entrada = el.querySelector<HTMLInputElement>('input[name="codigo_prueba"]');
    if (!entrada) throw new Error('Sin campo de prueba');
    entrada.value = codigo;
    entrada.dispatchEvent(new Event('input'));
    el.querySelector<HTMLButtonElement>('button')?.click();
    fixture.detectChanges();
  };

  return { el, probar, resolverCodigo };
}

describe('PruebaEtiquetaBasculaComponent', () => {
  it('muestra el producto y la cantidad de una etiqueta', () => {
    const { el, probar, resolverCodigo } = crear(of({ variante_id: 7, producto_nombre: 'Bistec de res', presentacion_id: null, presentacion_nombre: null, factor: '1.000', cantidad: '1.250' }));

    probar(' 2100123012508 ');

    expect(resolverCodigo).toHaveBeenCalledWith('2100123012508');
    expect(el.textContent).toContain('Bistec de res');
    expect(el.textContent).toContain('1.25');
  });

  it('un código que existe tal cual se anuncia como código normal', () => {
    const { el, probar } = crear(of({ variante_id: 7, producto_nombre: 'Agua 1 L', presentacion_id: null, presentacion_nombre: null, factor: '1.000' }));

    probar('7501234567890');

    expect(el.textContent).toContain('Agua 1 L');
    expect(el.textContent).toContain('código normal');
  });

  it('muestra el motivo del rechazo', () => {
    const rechazo = new HttpErrorResponse({ status: 422, error: { error_code: 'etiqueta_bascula_invalida', message: 'La etiqueta de báscula no es válida: el dígito verificador no coincide. Vuelve a escanearla.' } });
    const { el, probar } = crear(throwError(() => rechazo));

    probar('2100123012509');

    expect(el.textContent).toContain('el dígito verificador no coincide');
  });

  it('la etiqueta «Probar una etiqueta» apunta al campo del código', () => {
    const { el } = crear(of(null));

    const entrada = el.querySelector<HTMLInputElement>('input[name="codigo_prueba"]');
    const etiqueta = Array.from(el.querySelectorAll('label')).find((label) => label.textContent?.includes('Probar una etiqueta'));
    expect(entrada?.id).toMatch(/^ui-campo-control-/);
    expect(etiqueta?.htmlFor).toBe(entrada?.id);
  });

  it('sin permiso de ventas no ofrece la prueba', () => {
    const { el } = crear(of(null), false);

    expect(el.querySelector('input[name="codigo_prueba"]')).toBeNull();
    expect(el.textContent).toContain('ventas.crear');
  });
});
