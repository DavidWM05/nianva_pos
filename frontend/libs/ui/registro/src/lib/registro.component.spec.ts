import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { beforeEach, describe, expect, it } from 'vitest';

import { EstadoPagina, PantallaService, SectionComponent } from '@nianva/ui-layout';
import { RegistroComponent } from './registro.component';

@Component({
  standalone: true,
  imports: [RegistroComponent, SectionComponent],
  template: `
    <ui-registro
      variante="documento"
      [modo]="modo()"
      [estado]="estado()"
      [puedeEditar]="puedeEditar()"
      [enviando]="enviando()"
      [nuevo]="nuevo()"
      (editar)="ediciones = ediciones + 1"
      (guardar)="guardados = guardados + 1"
      (cancelar)="cancelados = cancelados + 1"
      (reintentar)="reintentos = reintentos + 1"
    >
      <div cabecera class="cabecera">Cabecera</div>
      <ui-section cuerpo titulo="Datos"><p class="dato">Dato</p></ui-section>
      <div lineas class="lineas">Líneas</div>
      <div totales class="totales">Totales</div>
      <div pestanas class="pestanas">Pestañas</div>
      <button acciones-extra class="extra" type="button">Imprimir</button>
    </ui-registro>
  `,
})
class AnfitrionComponent {
  readonly modo = signal<'lectura' | 'edicion'>('lectura');
  readonly estado = signal<EstadoPagina>('listo');
  readonly puedeEditar = signal(true);
  readonly enviando = signal(false);
  readonly nuevo = signal(false);
  ediciones = 0;
  guardados = 0;
  cancelados = 0;
  reintentos = 0;
}

describe('RegistroComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AnfitrionComponent],
      providers: [provideAnimationsAsync()],
    }).compileComponents();
  });

  function crear() {
    const fixture = TestBed.createComponent(AnfitrionComponent);
    fixture.detectChanges();

    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('lectura: muestra los huecos y solo Editar cuando se puede editar', () => {
    const { fixture, el } = crear();
    const botones = [...el.querySelectorAll('.ui-form-actions button')].map((boton) => boton.textContent?.trim());

    expect(el.querySelector('.cabecera')?.textContent).toBe('Cabecera');
    expect(el.querySelector('.dato')?.textContent).toBe('Dato');
    expect(el.querySelector('.lineas')?.textContent).toBe('Líneas');
    expect(el.querySelector('.totales')?.textContent).toBe('Totales');
    expect(el.querySelector('.pestanas')?.textContent).toBe('Pestañas');
    expect(el.querySelector('.extra')?.textContent).toBe('Imprimir');
    expect(botones).toEqual(['Imprimir', 'Editar']);

    el.querySelector<HTMLButtonElement>('.ui-form-actions button:last-child')?.click();
    expect(fixture.componentInstance.ediciones).toBe(1);
  });

  it('lectura sin permiso: no muestra Editar', () => {
    const { fixture, el } = crear();
    fixture.componentInstance.puedeEditar.set(false);
    fixture.detectChanges();

    expect(el.querySelector('.ui-form-actions')?.textContent).not.toContain('Editar');
  });

  it('edición: muestra Cancelar y Guardar, y emite sus salidas', () => {
    const { fixture, el } = crear();
    fixture.componentInstance.modo.set('edicion');
    fixture.detectChanges();

    const botones = [...el.querySelectorAll<HTMLButtonElement>('.ui-form-actions button')];
    expect(botones.map((boton) => boton.textContent?.trim())).toEqual(['Imprimir', 'Cancelar', 'Guardar']);

    botones[1].click();
    botones[2].click();
    expect(fixture.componentInstance.cancelados).toBe(1);
    expect(fixture.componentInstance.guardados).toBe(1);
  });

  it('cargando: usa el skeleton de la variante y no el contenido', () => {
    const { fixture, el } = crear();
    fixture.componentInstance.estado.set('cargando');
    fixture.detectChanges();

    expect(el.querySelectorAll('ui-skeleton').length).toBeGreaterThan(3);
    expect(el.querySelector('.cabecera')).toBeNull();
    expect(el.textContent).not.toMatch(/cargando/i);
  });


  it('nuevo: oculta pestañas y acciones extra', () => {
    const { fixture, el } = crear();
    fixture.componentInstance.nuevo.set(true);
    fixture.componentInstance.modo.set('edicion');
    fixture.detectChanges();

    expect(el.querySelector('.pestanas')).toBeNull();
    expect(el.querySelector('.extra')).toBeNull();
  });

  it('error: muestra el mensaje y Reintentar emite', () => {
    const { fixture, el } = crear();
    fixture.componentInstance.estado.set('error');
    fixture.detectChanges();

    expect(el.querySelector('[role="alert"]')?.textContent).toContain('No se pudo cargar');
    el.querySelector<HTMLButtonElement>('[role="alert"] button')?.click();
    expect(fixture.componentInstance.reintentos).toBe(1);
  });


  it('angosto: no activa la rejilla ancha', () => {
    TestBed.overrideProvider(PantallaService, {
      useValue: { angosta: signal(true), desdeLg: signal(false) },
    });
    const { el } = crear();

    expect(el.querySelector('ui-registro')?.classList).not.toContain('ui-registro--ancho');
  });

  it('marca la variante documento y la rejilla ancha', () => {
    TestBed.overrideProvider(PantallaService, {
      useValue: { angosta: signal(false), desdeLg: signal(true) },
    });
    const { el } = crear();

    expect(el.querySelector('ui-registro')?.classList).toContain('ui-registro--documento');
    expect(el.querySelector('ui-registro')?.classList).toContain('ui-registro--ancho');
  });
});
