import { TestBed } from '@angular/core/testing';
import { ProductoService } from '@nianva/domain-inventario';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { CompraFormComponent } from './compra-form/compra-form.component';
import { ProductoFormComponent } from './producto-form/producto-form.component';

describe('captura de lotes', () => {
  it('exige código o caducidad al comprar un producto con lotes', () => {
    TestBed.configureTestingModule({ imports: [CompraFormComponent] });
    const fixture = TestBed.createComponent(CompraFormComponent);
    fixture.componentRef.setInput('proveedores', [{ id: 1, razon_social: 'Proveedor' }]);
    fixture.componentRef.setInput('manejaLotes', true);
    fixture.detectChanges();
    const guardar = vi.fn();
    fixture.componentInstance.guardar.subscribe(guardar);

    fixture.componentInstance.onSubmit({ proveedor_id: 1 });
    expect(guardar).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Caducidad');
    expect(fixture.nativeElement.querySelector('input[type=month]')).toBeNull();
  });

  it('ofrece el interruptor y permite capturar un aviso propio', () => {
    TestBed.configureTestingModule({
      imports: [ProductoFormComponent],
      providers: [{ provide: ProductoService, useValue: { categorias: () => of([]), departamentos: () => of([]) } }],
    });
    const fixture = TestBed.createComponent(ProductoFormComponent);
    fixture.detectChanges();

    const control = fixture.nativeElement.querySelector('input[type=checkbox][role=switch]') as HTMLInputElement | null;
    expect(control).not.toBeNull();
    control!.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Días de aviso de caducidad');
  });
});
