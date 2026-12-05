import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Sesion, SesionActualService } from '@nianva/domain-sesion';
import { describe, expect, it } from 'vitest';

import { SidebarComponent } from './sidebar.component';

@Component({ standalone: true, template: '' })
class PaginaVacia {}

// UI-22 (UI19-I1): los enlaces y los encabezados de grupo usan los estados de navegación de la
// lib (color, hover, activo y foco sobre la superficie oscura) en vez de estilos propios (UI-16).
describe('estados de navegación de la barra lateral', () => {
  it('marca enlaces y encabezados como elementos de navegación y el activo con su estado', async () => {
    TestBed.configureTestingModule({
      imports: [SidebarComponent],
      providers: [provideRouter([{ path: '**', component: PaginaVacia }])],
    });
    TestBed.inject(SesionActualService).establecer({
      plan: null, permisos: [], modulos_activos: [],
    } as unknown as Sesion);
    const fixture = TestBed.createComponent(SidebarComponent);
    await TestBed.inject(Router).navigateByUrl('/nucleo');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    const enlaces = [...el.querySelectorAll('.sidebar__link')];
    expect(enlaces.length).toBeGreaterThan(0);
    expect(enlaces.every((enlace) => enlace.classList.contains('ui-navegacion-item'))).toBe(true);
    const encabezados = [...el.querySelectorAll('.sidebar__grupo-header')];
    expect(encabezados.every((boton) => boton.classList.contains('ui-navegacion-item'))).toBe(true);
    const activo = el.querySelector('.sidebar__link--active');
    expect(activo?.classList).toContain('ui-navegacion-item--activo');
  });
});
