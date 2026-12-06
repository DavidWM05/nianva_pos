import { TestBed } from '@angular/core/testing';
import { PrecioEscalonService } from '@nianva/domain-precios';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { MayoreoVarianteComponent } from './mayoreo-variante.component';

describe('MayoreoVarianteComponent', () => {
  const escalones = [
    { cantidad_minima: '12.000', precio: '8.50' },
    { cantidad_minima: '24.000', precio: '8.00' },
  ];

  function preparar(editable = true) {
    const servicio = {
      listar: vi.fn(() => of(escalones)),
      guardar: vi.fn(() => of(escalones)),
    };
    TestBed.configureTestingModule({
      imports: [MayoreoVarianteComponent],
      providers: [{ provide: PrecioEscalonService, useValue: servicio }],
    });
    const fixture = TestBed.createComponent(MayoreoVarianteComponent);
    fixture.componentRef.setInput('varianteId', 17);
    fixture.componentRef.setInput('editable', editable);
    fixture.detectChanges();
    const vista = fixture.nativeElement as HTMLElement;
    return { fixture, servicio, vista };
  }

  it('muestra los escalones y permite guardar el conjunto completo', () => {
    const { servicio, vista } = preparar();
    (vista.querySelector('button[type=submit]') as HTMLButtonElement | null)?.click();
    expect(servicio.listar).toHaveBeenCalledWith(17);
    expect(servicio.guardar).toHaveBeenCalledWith(17, {
      escalones: [{ cantidad_minima: 12, precio: 8.5 }, { cantidad_minima: 24, precio: 8 }],
    });
  });

  it('rechaza localmente una cantidad inválida', () => {
    const { fixture, servicio, vista } = preparar();
    const cantidad = vista.querySelector<HTMLInputElement>('input[aria-label="Cantidad mínima del escalón 1"]');
    expect(cantidad).not.toBeNull();
    cantidad!.value = '1';
    cantidad!.dispatchEvent(new Event('input'));
    (vista.querySelector('form') as HTMLFormElement).dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(servicio.guardar).not.toHaveBeenCalled();
    expect(vista.textContent).toContain('La cantidad debe ser mayor que 1.');
  });

  it('muestra el error de negocio en la fila indicada por el servidor', () => {
    const { fixture, servicio, vista } = preparar();
    servicio.guardar.mockReturnValue(throwError(() => ({
      error: { error_code: 'escalones_invalidos', message: 'Revisa el segundo escalón.', indice: 1 },
    })));
    (vista.querySelector('button[type=submit]') as HTMLButtonElement | null)?.click();
    fixture.detectChanges();
    expect(vista.textContent).toContain('Revisa el segundo escalón.');
  });

  it('presenta los precios sin controles cuando solo tiene permiso de lectura', () => {
    const { vista } = preparar(false);
    expect(vista.textContent).toContain('$8.50');
    expect(vista.querySelector('input, button[type=submit]')).toBeNull();
  });
});
