import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { PantallaService } from '@nianva/ui-layout';
import { CampoComponent } from '@nianva/ui-forms';

import { ColumnaLinea, LineaCeldaDirectiva, LineasComponent, ModoLineas } from './lineas.component';

interface Linea {
  producto: string;
  cantidad: number;
}

@Component({
  standalone: true,
  imports: [CampoComponent, LineaCeldaDirectiva, LineasComponent],
  template: `
    <ui-lineas
      [columnas]="columnas"
      [filas]="filas()"
      [modo]="modo()"
      [cargando]="cargando()"
      [etiquetaLinea]="etiqueta"
      [titulo]="'Líneas de la venta'"
      (quitar)="quitadas.push($event)"
    >
      <ng-template uiLineaCelda="producto" let-linea>{{ linea.producto }}</ng-template>
      <ng-template uiLineaCelda="cantidad" let-linea>
        <ui-campo etiqueta="Cantidad">
          <input [attr.aria-label]="'Cantidad de ' + linea.producto" [value]="linea.cantidad" />
        </ui-campo>
      </ng-template>
      <div agregar>
        <label for="buscar-linea">Buscar producto</label>
        <input id="buscar-linea" />
        <button type="button">Agregar</button>
      </div>
    </ui-lineas>
  `,
})
class AnfitrionComponent {
  readonly columnas: ColumnaLinea[] = [
    { campo: 'producto', encabezado: 'Producto', ocultarEnTarjeta: true },
    { campo: 'cantidad', encabezado: 'Cantidad', alineacion: 'derecha' },
  ];
  readonly filas = signal<Linea[]>([
    { producto: 'Agua 1 L', cantidad: 2 },
    { producto: 'Refresco', cantidad: 1 },
  ]);
  readonly modo = signal<ModoLineas>('lectura');
  readonly cargando = signal(false);
  readonly etiqueta = (linea: Linea) => linea.producto;
  readonly quitadas: Array<{ fila: Linea; indice: number }> = [];
}

describe('LineasComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [AnfitrionComponent] }).compileComponents();
  });

  function crear() {
    const fixture = TestBed.createComponent(AnfitrionComponent);
    fixture.detectChanges();

    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it(' lectura: pinta encabezados y celdas con las plantillas, sin acciones', () => {
    const { el } = crear();

    expect(el.querySelector('table')?.getAttribute('aria-label')).toBe('Líneas de la venta');
    expect([...el.querySelectorAll('th')].map((th) => th.textContent?.trim())).toEqual([
      'Producto',
      'Cantidad',
    ]);
    expect(el.textContent).toContain('Agua 1 L');
    expect(el.querySelector('input[aria-label="Cantidad de Agua 1 L"]')).not.toBeNull();
    expect(el.querySelector('button')).toBeNull();
    expect(el.querySelector('.ui-lineas__agregar')).toBeNull();
  });

  it('edición: muestra la fila para agregar y Quitar con etiqueta accesible', () => {
    const { fixture, el } = crear();
    fixture.componentInstance.modo.set('edicion');
    fixture.detectChanges();

    expect(el.querySelector('.ui-lineas__agregar')?.textContent).toContain('Buscar producto');
    const quitar = el.querySelector<HTMLButtonElement>('button[aria-label="Quitar línea 1: Agua 1 L"]');
    expect(quitar).not.toBeNull();

    quitar?.click();
    expect(fixture.componentInstance.quitadas).toEqual([{ fila: { producto: 'Agua 1 L', cantidad: 2 }, indice: 0 }]);
  });

  it('angosto: cada línea es una tarjeta', () => {
    TestBed.overrideProvider(PantallaService, {
      useValue: { angosta: signal(true), desdeLg: signal(false) },
    });
    const { el } = crear();

    expect(el.querySelector('table')).toBeNull();
    expect(el.querySelector('ul')?.getAttribute('aria-label')).toBe('Líneas de la venta');
    expect(el.querySelectorAll('li').length).toBe(2);
    expect(el.textContent).toContain('Agua 1 L');
  });


  it('en tabla la etiqueta del input queda solo para lectores', () => {
    const { fixture, el } = crear();
    fixture.componentInstance.modo.set('edicion');
    fixture.detectChanges();

    const label = el.querySelector('ui-campo label') as HTMLElement;
    expect(label).not.toBeNull();
    expect(getComputedStyle(label).position).toBe('absolute');
  });

  it('en tarjeta la etiqueta del input queda solo para lectores', () => {
    TestBed.overrideProvider(PantallaService, {
      useValue: { angosta: signal(true), desdeLg: signal(false) },
    });
    const fixture = TestBed.createComponent(AnfitrionComponent);
    fixture.componentInstance.modo.set('edicion');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    const label = el.querySelector('.ui-tarjeta ui-campo label') as HTMLElement;

    expect(label).not.toBeNull();
    expect(getComputedStyle(label).position).toBe('absolute');
  });

  it('en tarjeta el producto sale solo en el título, no como columna', () => {
    TestBed.overrideProvider(PantallaService, {
      useValue: { angosta: signal(true), desdeLg: signal(false) },
    });
    const fixture = TestBed.createComponent(AnfitrionComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.ui-tarjeta__titulo')?.textContent).toContain('Agua 1 L');
    expect([...el.querySelectorAll('.ui-tarjeta dt')].map((dt) => dt.textContent?.trim())).not.toContain('Producto');
  });
  it('sin líneas muestra el estado vacío', () => {
    const { fixture, el } = crear();
    fixture.componentInstance.filas.set([]);
    fixture.detectChanges();

    expect(el.querySelector('ui-empty')?.textContent).toContain('No hay líneas');
    expect(el.querySelector('table')).toBeNull();
  });

  it('cargando muestra skeleton y no la tabla', () => {
    const { fixture, el } = crear();
    fixture.componentInstance.cargando.set(true);
    fixture.detectChanges();

    expect(el.querySelectorAll('ui-skeleton').length).toBe(3);
    expect(el.querySelector('table')).toBeNull();
  });
});
