import { TestBed } from '@angular/core/testing';
import { ProductoService } from '@nianva/domain-inventario';
import { of } from 'rxjs';
import { ProductoFormComponent } from './producto-form.component';

describe('ProductoFormComponent y el tipo de producto', () => {
  it('permite elegir Servicio y oculta los controles de lotes sin perder el nombre', async () => {
    await TestBed.configureTestingModule({
      imports: [ProductoFormComponent],
      providers: [{
        provide: ProductoService,
        useValue: { categorias: () => of([]), departamentos: () => of([]) },
      }],
    }).compileComponents();
    const fixture = TestBed.createComponent(ProductoFormComponent);
    fixture.detectChanges();
    const pantalla: HTMLElement = fixture.nativeElement;
    const tipo = Array.from(pantalla.querySelectorAll('select')).find((select) =>
      Array.from(select.options).some((opcion) => opcion.text.trim() === 'Servicio'),
    );
    expect(tipo).toBeDefined();
    expect(pantalla.querySelector('[role="switch"]')).not.toBeNull();
    const nombre = pantalla.querySelector<HTMLInputElement>('input#nombre')!;
    nombre.value = 'Copias';
    nombre.dispatchEvent(new Event('input'));
    tipo!.selectedIndex = Array.from(tipo!.options).findIndex((opcion) => opcion.text.trim() === 'Servicio');
    tipo!.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(pantalla.querySelector('[role="switch"]')).toBeNull();
    expect(nombre.value).toBe('Copias');
  });
});
