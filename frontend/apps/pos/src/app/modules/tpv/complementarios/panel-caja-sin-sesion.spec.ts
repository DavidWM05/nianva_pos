import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { CajaActual, CajaService, GastoService } from '@nianva/domain-tpv';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { PanelCajaVentaComponent } from './panel-caja-venta.component';

// UI19-H5-10: sin caja abierta el panel no ofrece gastos ni cierre (no hay sesión sobre la cual
// operar); ofrece ir a Caja para abrirla, solo a quien tiene permiso de apertura.
describe('Panel de caja sin caja abierta', () => {
  const todos: CajaActual['permisos'] = { abrir: true, cerrar: true, gastos_ver: true, gastos_crear: true };
  const sesion: CajaActual['sesion'] = { id: 'caja-1', folio: 'C-1', sucursal_id: 1, usuario_id: 1, monto_apertura: '0.00', monto_cierre: null, total_ventas_sistema: null, diferencia: null, fecha_apertura: '2026-12-03T10:00:00Z', fecha_cierre: null, estado: 'abierta' };

  async function crear(estado: CajaActual) {
    await TestBed.configureTestingModule({
      imports: [PanelCajaVentaComponent],
      providers: [
        provideAnimationsAsync(),
        provideRouter([]),
        { provide: CajaService, useValue: { actual: vi.fn().mockReturnValue(of(estado)) } },
        { provide: GastoService, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(PanelCajaVentaComponent);
    fixture.componentInstance['abrir']();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function enlaces(raiz: HTMLElement): string[] {
    return [...raiz.querySelectorAll('a')].map((a) => a.textContent?.trim() ?? '');
  }

  it('sin sesión oculta gastos y cierre y ofrece Ir a Caja', async () => {
    const raiz = await crear({ sesion: null, resumen: null, permisos: todos });
    expect(raiz.textContent).not.toContain('Gastos de la sesión');
    expect(enlaces(raiz)).toEqual(['Ir a Caja']);
    expect(raiz.querySelector('a')?.getAttribute('href')).toBe('/tpv/caja');
  });

  it('sin sesión y sin permiso de apertura no ofrece ningún enlace', async () => {
    const raiz = await crear({ sesion: null, resumen: null, permisos: { ...todos, abrir: false } });
    expect(enlaces(raiz)).toEqual([]);
  });

  it('con sesión no ofrece Ir a Caja', async () => {
    const raiz = await crear({ sesion, resumen: { ventas_count: 0, total_ventas: '0.00', total_gastos: '0.00' }, permisos: todos });
    expect(enlaces(raiz)).toEqual(['Registrar gasto en Caja', 'Ir al cierre de caja']);
  });
});
