import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Sesion, SesionActualService } from '@nianva/domain-sesion';
import { beforeEach, describe, expect, it } from 'vitest';

import { SidebarComponent } from './sidebar.component';

describe('plan en la barra lateral administrativa', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [SidebarComponent], providers: [provideRouter([])] });
  });

  function montar(plan: Sesion['plan']): HTMLElement {
    TestBed.inject(SesionActualService).establecer({
      plan,
      permisos: [],
      modulos_activos: [],
    } as unknown as Sesion);
    const fixture = TestBed.createComponent(SidebarComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('muestra el nombre del plan concedido debajo de la marca', () => {
    const el = montar({ codigo: 'avanzado', nombre: 'Avanzado', features: [] });
    // UI19-I1: el plan es el detalle de ui-marca, debajo del nombre.
    const nombre = el.querySelector('.sidebar__brand ui-marca .ui-marca__nombre');

    expect(nombre?.nextElementSibling?.textContent?.trim()).toBe('Avanzado');
  });

  it('omite la etiqueta cuando la sesión no trae plan concedido', () => {
    const el = montar({ codigo: 'basico', nombre: 'Básico', features: [] });
    expect(el.querySelector('.sidebar__brand .ui-marca__detalle')?.textContent?.trim()).toBe('Básico');

    const sesion = TestBed.inject(SesionActualService);
    sesion.establecer({ ...sesion.sesion() as Sesion, plan: null });
    TestBed.tick();

    expect(el.querySelector('.sidebar__brand .ui-marca__detalle')).toBeNull();
  });
});
