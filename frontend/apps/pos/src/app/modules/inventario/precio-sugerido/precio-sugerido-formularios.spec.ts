import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { describe, expect, it } from 'vitest';

import { CompraFormComponent } from '../compra-form/compra-form.component';
import { VarianteFormComponent } from '../variante-form/variante-form.component';
import { ParametrosPrecioService } from './parametros-precio.service';

// D18: el aviso de precio sugerido en el formulario de variante (con lo que hereda del producto)
// y en la compra (costo capturado contra el precio vigente de la variante).

const producto = { precio_venta: '116.00', precio_compra: '65.00', tasa_iva: '16.0000', exento_iva: false };

function configurar() {
  TestBed.configureTestingModule({
    providers: [provideAnimationsAsync(), { provide: ParametrosPrecioService, useValue: { parametros: signal({ margen: '35.00', tasaIva: '16.0000' }) } }],
  });
}

function escribir(fixture: { detectChanges(): void }, entrada: HTMLInputElement | null | undefined, valor: string) {
  if (!entrada) throw new Error('Sin campo');
  entrada.value = valor;
  entrada.dispatchEvent(new Event('input'));
  entrada.dispatchEvent(new Event('blur'));
  fixture.detectChanges();
}

describe('Precio sugerido en los formularios', () => {
  it('la variante vacía usa el costo y el precio del producto; su costo propio manda', () => {
    configurar();
    const fixture = TestBed.createComponent(VarianteFormComponent);
    fixture.componentInstance.referencia = producto;
    fixture.componentInstance.ngOnChanges({});
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.textContent).toContain('Precio sugerido: $116.00 para un margen de 35.00 %');
    escribir(fixture, el.querySelectorAll<HTMLInputElement>('ui-input-dinero input')[1], '100.01');

    expect(el.textContent).toContain('El precio sin IVA queda por debajo del costo.');
  });

  it('la compra compara el costo capturado con el precio vigente', () => {
    configurar();
    const fixture = TestBed.createComponent(CompraFormComponent);
    fixture.componentInstance.proveedores = [];
    fixture.componentInstance.referencia = { ...producto, precio_venta: '58.00' };
    fixture.componentInstance.ngOnChanges();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    escribir(fixture, el.querySelector<HTMLInputElement>('ui-input-dinero input'), '60');

    expect(el.textContent).toContain('Precio sugerido: $107.08 para un margen de 35.00 %');
    expect(el.textContent).toContain('El precio sin IVA queda por debajo del costo.');
  });
});
