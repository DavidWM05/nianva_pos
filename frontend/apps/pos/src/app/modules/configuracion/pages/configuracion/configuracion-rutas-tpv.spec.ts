import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { SesionActualService, type Sesion } from '@nianva/domain-sesion';
import { REGISTRO_NAVEGACION, type EntradaNavegacion } from '@nianva/ui-layout';
import { describe, expect, it } from 'vitest';

import { appRoutes } from '../../../../app.routes';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';

describe('Páginas de configuración', () => {
  async function montar(url: string) {
    const rutas = appRoutes.flatMap((ruta) => ruta.children ?? [])
      .filter(({ path }) => path === 'configuracion' || path === 'configuracion/tpv');
    const registro: EntradaNavegacion[] = [
      { clave: 'empresa', nombre: 'Empresa', ruta: 'configuracion', icono: 'pi pi-briefcase' },
      { clave: 'configuracion-tpv', nombre: 'TPV', ruta: 'configuracion/tpv', icono: 'pi pi-shopping-cart' },
    ];
    TestBed.configureTestingModule({
      providers: [
        ...proveedoresDePantalla(), provideRouter(rutas),
        { provide: REGISTRO_NAVEGACION, useValue: registro },
        provideHttpClient(), provideHttpClientTesting(),
      ],
    });
    TestBed.inject(SesionActualService).establecer({
      permisos: ['configuracion.ver', 'configuracion.editar'], modulos_activos: [],
    } as unknown as Sesion);
    const harness = await RouterTestingHarness.create(url);
    const el = harness.routeNativeElement;
    expect(el).not.toBeNull();
    return { el, harness, http: TestBed.inject(HttpTestingController) };
  }

  it('monta la ruta del TPV con título propio y sin pedir la licencia local', async () => {
    const { el, http } = await montar('/configuracion/tpv');
    expect(el?.querySelector('h1')?.textContent?.trim()).toBe('TPV');
    expect(el?.querySelector('nucleo-configurador-tpv')).not.toBeNull();
    http.expectNone(({ url }) => url.endsWith('/licencia-local'));
    http.expectOne(({ url }) => url.endsWith('/configuracion/tpv'));
  });

  it('mantiene Empresa, Licencia y Giro como las únicas pestañas de Configuración', async () => {
    const { el, harness, http } = await montar('/configuracion');
    for (const peticion of http.match(() => true)) {
      peticion.flush(null, { status: 403, statusText: 'Prohibido' });
    }
    harness.detectChanges();
    expect(Array.from(el?.querySelectorAll('[role="tab"]') ?? [], (tab) => tab.textContent?.trim()))
      .toEqual(['Empresa', 'Licencia', 'Giro']);
  });
});
