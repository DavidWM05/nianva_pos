import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { CajaService } from '@nianva/domain-tpv';
import { SesionActualService } from '@nianva/domain-sesion';
import { ToastService } from '@nianva/ui-shared';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../auth/auth.service';
import { BloqueoSesionService } from '../../../auth/bloqueo-sesion.service';
import { AccionesEspacioVentaService } from './acciones-espacio-venta.service';
import { EspacioVentaLayoutComponent } from './espacio-venta-layout.component';

describe('EspacioVentaLayoutComponent H5-6', () => {
  async function crear(herramientas: string[], visibles: Record<string, boolean>, fallaBloqueo = false) {
    await TestBed.configureTestingModule({
      imports: [EspacioVentaLayoutComponent],
      providers: [
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: SesionActualService, useValue: {
          sesion: signal({ usuario: { id: 1, nombre: 'Ana', apellido: 'Perez' }, sucursal: { id: 1, nombre: 'Centro' }, terminal: { id: 2, nombre: 'Caja 1' }, tpv: { herramientas } }).asReadonly(),
          soloLectura: signal(false).asReadonly(),
          licencia: signal(null).asReadonly(),
          visible: (permiso: string) => visibles[permiso] ?? true,
        } },
        { provide: CajaService, useValue: { actual: vi.fn().mockReturnValue(of({ sesion: { id: 1 }, resumen: null, permisos: {} })) } },
        { provide: AccionesEspacioVentaService, useValue: { buscar: vi.fn(), cobrar: vi.fn(), cancelarLinea: vi.fn(), cancelarVenta: vi.fn(), agregarLinea: vi.fn() } },
        { provide: AuthService, useValue: { bloquearSesion: vi.fn().mockReturnValue(fallaBloqueo ? throwError(() => new HttpErrorResponse({ status: 409, error: { error_code: 'pin_caja_no_configurado' } })) : of(undefined)) } },
        { provide: BloqueoSesionService, useValue: { activar: vi.fn() } },
        { provide: ToastService, useValue: { error: vi.fn() } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(EspacioVentaLayoutComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('muestra solo las herramientas configuradas y permitidas', async () => {
    const fixture = await crear(['consulta_precio', 'devoluciones', 'historial', 'caja', 'bloqueo', 'descuentos'], { 'caja.ver': false });
    const nav = (fixture.nativeElement as HTMLElement).querySelector('nav[aria-label="Acciones de venta"]');
    const texto = nav?.textContent ?? '';
    expect(texto).toContain('Consulta de precio');
    expect(texto).toContain('Devoluciones');
    expect(texto).toContain('Historial');
    expect(texto).toContain('Bloqueo');
    expect(texto).not.toContain('Caja');
    expect(texto).not.toContain('Descuentos');
  });

  it('oculta la consulta de precio sin permiso ventas.crear', async () => {
    const fixture = await crear(['consulta_precio'], { 'ventas.crear': false });
    const nav = (fixture.nativeElement as HTMLElement).querySelector('nav[aria-label="Acciones de venta"]');
    expect(nav?.textContent).not.toContain('Consulta de precio');
  });

  it('mantiene el bloqueo existente y el mismo aviso de PIN del menú', async () => {
    const fixture = await crear(['bloqueo'], {}, true);
    const toast = TestBed.inject(ToastService) as unknown as { error: ReturnType<typeof vi.fn> };
    const boton = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('nav[aria-label="Acciones de venta"] button')].find((b) => b.getAttribute('aria-label') === 'Bloqueo');
    boton?.click();
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('Preferencias'), 'Sin PIN de caja');
  });

  it('ordena las herramientas como las configura la sesión', async () => {
    const fixture = await crear(['devoluciones', 'consulta_precio'], {});
    const acciones = [...(fixture.nativeElement as HTMLElement).querySelectorAll('nav[aria-label="Acciones de venta"] button, nav[aria-label="Acciones de venta"] a')].map((b) => b.textContent?.trim());
    expect(acciones.slice(4)).toEqual(['Devoluciones', 'Consulta de precio']);
  });
});
