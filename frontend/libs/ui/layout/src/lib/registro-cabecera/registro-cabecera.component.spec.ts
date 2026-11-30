import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { REGISTRO_NAVEGACION } from '../navegacion/registro-navegacion';
import { PantallaService } from '../shell/pantalla.service';
import { MetadatoRegistro, RegistroCabeceraComponent } from './registro-cabecera.component';

@Component({
  standalone: true,
  imports: [RegistroCabeceraComponent],
  template: `
    <ui-registro-cabecera
      clave="catalogo-registro"
      titulo="Aceite de oliva 1 L"
      folio="P-001"
      estado="completado"
      entidadEstado="apartado"
      [metadatos]="metadatos"
      [mostrarMigas]="true"
    />
  `,
})
class AnfitrionComponent {
  readonly metadatos: MetadatoRegistro[] = [
    { etiqueta: 'Fecha', valor: '30/11/2026' },
    { etiqueta: 'Sucursal', valor: 'Centro' },
  ];
}

describe('RegistroCabeceraComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AnfitrionComponent],
      providers: [
        provideRouter([]),
        {
          provide: REGISTRO_NAVEGACION,
          useValue: [
            {
              clave: 'catalogo-registro',
              ruta: 'registro',
              nombre: 'Plantilla de registro',
              icono: 'pi pi-file',
            },
          ],
        },
      ],
    });
  });

  it('muestra migas, icono, título, folio, badge y metadatos', () => {
    const fixture = TestBed.createComponent(AnfitrionComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('.ui-migas')?.textContent).toContain('Plantilla de registro');
    expect(el.querySelector('h1')?.textContent?.trim()).toBe('Aceite de oliva 1 L');
    expect(el.querySelector('.ui-registro-cabecera__folio')?.textContent?.trim()).toBe('Folio P-001');
    expect(el.querySelector('ui-badge')?.textContent).toContain('Completado');
    expect(el.querySelector('dl')?.textContent).toContain('Sucursal');
    expect(el.querySelector('dl')?.textContent).toContain('Centro');
  });


  it('por defecto no repite las migas que pinta el shell', () => {
    const fixture = TestBed.createComponent(RegistroCabeceraComponent);
    fixture.componentRef.setInput('clave', 'catalogo-registro');
    fixture.componentRef.setInput('titulo', 'Aceite de oliva 1 L');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('ui-migas')).toBeNull();
  });
  it('falla si la clave no está en el registro de navegación', () => {
    const fixture = TestBed.createComponent(RegistroCabeceraComponent);
    fixture.componentRef.setInput('clave', 'no-existe');
    fixture.componentRef.setInput('titulo', 'Nuevo');

    expect(() => fixture.detectChanges()).toThrow(/no-existe/);
  });


  it('angosto: marca el host para apilar la cabecera', () => {
    TestBed.overrideProvider(PantallaService, {
      useValue: { angosta: signal(true), desdeLg: signal(false) },
    });
    const fixture = TestBed.createComponent(AnfitrionComponent);
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('ui-registro-cabecera')?.classList).toContain(
      'ui-registro-cabecera--angosta',
    );
  });

  it('sin estado no pinta el badge', () => {
    TestBed.overrideProvider(REGISTRO_NAVEGACION, {
      useValue: [{ clave: 'productos', ruta: 'productos', nombre: 'Productos', icono: 'pi pi-box' }],
    });
    const fixture = TestBed.createComponent(RegistroCabeceraComponent);
    fixture.componentRef.setInput('clave', 'productos');
    fixture.componentRef.setInput('titulo', 'Nuevo producto');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('ui-badge')).toBeNull();
  });
});
