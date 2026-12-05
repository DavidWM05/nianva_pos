import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { CajaService } from '@nianva/domain-tpv';
import { SesionActualService } from '@nianva/domain-sesion';
import { PantallaService } from '@nianva/ui-layout';
import { ToastService } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../auth/auth.service';
import { BloqueoSesionService } from '../../../auth/bloqueo-sesion.service';
import { AccionesEspacioVentaService } from './acciones-espacio-venta.service';
import { EspacioVentaLayoutComponent } from './espacio-venta-layout.component';

// UI19-H5-10: en el ancho angosto la barra deja fijas las acciones de la venta y agrupa las
// herramientas configuradas en «Más acciones», sin desplazamiento horizontal. La consulta de precio
// tiene su propio icono, distinto del de buscar producto.
describe('EspacioVentaLayoutComponent H5-10', () => {
  async function crear(herramientas: string[], angosta: boolean) {
    await TestBed.configureTestingModule({
      imports: [EspacioVentaLayoutComponent],
      providers: [
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: SesionActualService, useValue: {
          sesion: signal({ usuario: { id: 1, nombre: 'Ana', apellido: 'Perez' }, sucursal: { id: 1, nombre: 'Centro' }, terminal: { id: 2, nombre: 'Caja 1' }, tpv: { herramientas } }).asReadonly(),
          soloLectura: signal(false).asReadonly(),
          licencia: signal(null).asReadonly(),
          visible: () => true,
        } },
        { provide: PantallaService, useValue: { ventaAngosta: signal(angosta).asReadonly(), angosta: signal(angosta).asReadonly(), desdeLg: signal(!angosta).asReadonly() } },
        { provide: CajaService, useValue: { actual: vi.fn().mockReturnValue(of({ sesion: { id: 1 }, resumen: null, permisos: {} })) } },
        { provide: AccionesEspacioVentaService, useValue: { buscar: vi.fn(), cobrar: vi.fn(), cancelarLinea: vi.fn(), cancelarVenta: vi.fn(), agregarLinea: vi.fn() } },
        { provide: AuthService, useValue: { bloquearSesion: vi.fn().mockReturnValue(of(undefined)) } },
        { provide: BloqueoSesionService, useValue: { activar: vi.fn() } },
        { provide: ToastService, useValue: { error: vi.fn() } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(EspacioVentaLayoutComponent);
    fixture.detectChanges();
    return fixture;
  }

  function etiquetasDeLaBarra(raiz: HTMLElement): (string | null)[] {
    return [...raiz.querySelectorAll('nav[aria-label="Acciones de venta"] button, nav[aria-label="Acciones de venta"] a')].map((el) => el.getAttribute('aria-label'));
  }

  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((el) => (el.innerHTML = '')));

  it('la consulta de precio usa un icono distinto al de buscar producto', async () => {
    const fixture = await crear(['consulta_precio'], false);
    const nav = (fixture.nativeElement as HTMLElement).querySelector('nav[aria-label="Acciones de venta"]');
    const icono = (etiqueta: string) => nav?.querySelector(`[aria-label="${etiqueta}"] .espacio-venta__accion-icono`)?.className;
    expect(icono('Consulta de precio')).toContain('pi-tag');
    expect(icono('Buscar producto')).toContain('pi-search');
  });

  it('en angosto deja las acciones de la venta y agrupa las herramientas en «Más acciones»', async () => {
    const fixture = await crear(['devoluciones', 'consulta_precio', 'bloqueo'], true);
    const raiz = fixture.nativeElement as HTMLElement;
    expect(etiquetasDeLaBarra(raiz)).toEqual(['Buscar producto', 'Cobrar', 'Cancelar linea', 'Cancelar venta', 'Más acciones']);

    raiz.querySelector<HTMLButtonElement>('nav [aria-label="Más acciones"]')?.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const opciones = [...document.querySelectorAll('.cdk-overlay-container [role="menuitem"]')];
    expect(opciones.map((opcion) => opcion.textContent?.trim())).toEqual(['Devoluciones', 'Consulta de precio', 'Bloqueo']);
    expect(opciones.every((opcion) => opcion.querySelector('i.pi') !== null)).toBe(true);
  });

  it('en angosto sin herramientas no muestra «Más acciones»', async () => {
    const fixture = await crear([], true);
    expect(etiquetasDeLaBarra(fixture.nativeElement as HTMLElement)).toEqual(['Buscar producto', 'Cobrar', 'Cancelar linea', 'Cancelar venta']);
  });

  it('en ancho las herramientas siguen en la barra, sin «Más acciones»', async () => {
    const fixture = await crear(['devoluciones', 'bloqueo'], false);
    expect(etiquetasDeLaBarra(fixture.nativeElement as HTMLElement)).toEqual(['Buscar producto', 'Cobrar', 'Cancelar linea', 'Cancelar venta', 'Devoluciones', 'Bloqueo']);
  });
});
