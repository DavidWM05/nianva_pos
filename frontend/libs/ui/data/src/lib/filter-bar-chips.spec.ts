import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { FiltroAplicado } from './filtros.types';
import { FilterBarComponent } from './filter-bar.component';

@Component({
  standalone: true,
  imports: [FilterBarComponent],
  template: `<ui-filter-bar [filtrosAplicados]="filtros()" (quitarFiltro)="quitado.set($event)" />`,
})
class AnfitrionComponent {
  readonly filtros = signal<readonly FiltroAplicado[]>([]);
  readonly quitado = signal<string | null>(null);
}

describe('FilterBarComponent chips aplicados', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [AnfitrionComponent] });
  });

  function render(filtros: readonly FiltroAplicado[]) {
    const fixture = TestBed.createComponent(AnfitrionComponent);
    fixture.componentInstance.filtros.set(filtros);
    fixture.detectChanges();
    return fixture;
  }

  it('un chip con clave muestra el boton y emite su clave', () => {
    const fixture = render([{ clave: 'activo', etiqueta: 'estado', valor: 'Activos' }]);
    const boton = fixture.nativeElement.querySelector('.ui-filter-bar__chip button') as HTMLButtonElement;

    expect(boton).not.toBeNull();
    expect(boton.querySelector('i')?.className).toBe('pi pi-times');
    expect(boton.getAttribute('aria-label')).toBe('Quitar filtro estado');

    boton.click();
    expect(fixture.componentInstance.quitado()).toBe('activo');
  });

  it('un chip sin clave no muestra boton', () => {
    const fixture = render([{ etiqueta: 'categoria', valor: 'Bebidas' }]);

    expect(fixture.nativeElement.querySelector('.ui-filter-bar__chip button')).toBeNull();
  });
});
