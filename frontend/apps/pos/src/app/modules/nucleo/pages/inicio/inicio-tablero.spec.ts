import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { InicioService, type InicioResumenMetricas, type SerieInicio } from '@nianva/domain-nucleo';
import { SesionActualService, type Sesion } from '@nianva/domain-sesion';
import { CajaService } from '@nianva/domain-tpv';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { InicioComponent } from './inicio.component';

// UI-22 (UI19-I5): Inicio muestra las comparaciones y la serie que publica el servidor, una
// gráfica con selector de periodo y el menú «⋮» solo donde hay un reporte que se puede ver.
function resumen(): InicioResumenMetricas {
  return {
    fecha_corte: '2026-06-16',
    zona_horaria: 'America/Mexico_City',
    sucursal_id: 1,
    ventas_hoy: { cantidad: 2, total: '200.00' },
    gastos_hoy: '30.00',
    ventas_netas_comerciales_mes: '300.00',
    rentabilidad_mes: null,
    productos_activos: 14,
    alertas_stock_bajo: 3,
    comparaciones: {
      ventas_hoy: { anterior: '100.00', variacion_porcentaje: '100.00', desde: '2026-06-09', hasta: '2026-06-09' },
      tickets_hoy: { anterior: 2, variacion_porcentaje: '0.00', desde: '2026-06-09', hasta: '2026-06-09' },
      gastos_hoy: { anterior: '20.00', variacion_porcentaje: '50.00', desde: '2026-06-09', hasta: '2026-06-09' },
      ventas_netas_comerciales_mes: { anterior: '200.00', variacion_porcentaje: '50.00', desde: '2026-05-01', hasta: '2026-05-05' },
    },
    ventas_ultimos_siete_dias: Array.from({ length: 7 }, (_, indice) => ({
      fecha: '2026-06-' + (10 + indice), vendido: String(10 * (indice + 1)) + '.00', ventas_netas_comerciales: '0.00',
    })),
    ranking_variantes: [],
    apartados_por_vencer: [],
  };
}

function serie(periodo: '30d' | '12m'): SerieInicio {
  return periodo === '30d'
    ? { periodo, agrupacion: 'dia', desde: '2026-05-18', hasta: '2026-06-16', puntos: Array.from({ length: 30 }, (_, i) => ({
      fecha: '2026-05-' + String(18 + i).padStart(2, '0'), vendido: '1.00', ventas_netas_comerciales: '1.00',
    })).map((punto, i) => (i < 14 ? punto : { ...punto, fecha: '2026-06-' + String(i - 13).padStart(2, '0') })) }
    : { periodo, agrupacion: 'mes', desde: '2025-07-01', hasta: '2026-06-16', puntos: [
      { fecha: '2025-07', vendido: '25.50', ventas_netas_comerciales: '25.50' },
      { fecha: '2025-08', vendido: '0.00', ventas_netas_comerciales: '0.00' },
    ] };
}

function sesion(permisos: string[]): Sesion {
  return { usuario: { id: 1, tenant_id: 1 }, modulos_activos: [], permisos } as unknown as Sesion;
}

async function montar({ permisos = ['reportes.ver'] as string[] | null, serieFalla = false } = {}) {
  const pedirSerie = vi.fn((periodo: '7d' | '30d' | '12m') => serieFalla
    ? throwError(() => new HttpErrorResponse({ status: 500 }))
    : of(serie(periodo as '30d' | '12m')));
  TestBed.configureTestingModule({
    imports: [InicioComponent],
    providers: [
      ...proveedoresDePantalla(),
      { provide: InicioService, useValue: { resumen: () => of(resumen()), serie: pedirSerie } },
      { provide: CajaService, useValue: { actual: () => of({ sesion: null, resumen: null }) } },
    ],
  });
  if (permisos !== null) TestBed.inject(SesionActualService).establecer(sesion(permisos));
  const fixture = TestBed.createComponent(InicioComponent);
  fixture.detectChanges();
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const kpi = (etiqueta: string) => [...el.querySelectorAll('ui-kpi')]
    .find((nodo) => nodo.textContent?.includes(etiqueta)) as HTMLElement | undefined;
  const periodo = async (texto: string) => {
    const boton = [...el.querySelectorAll<HTMLButtonElement>('[role="group"] button')].find((b) => b.textContent?.trim() === texto);
    boton?.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  return { el, kpi, periodo, pedirSerie };
}

describe('tablero de Inicio', () => {
  it('muestra la comparación del día con el día comparado que publica el servidor', async () => {
    const { kpi } = await montar();

    expect(kpi('Ventas de hoy')?.textContent).toContain('+100 %');
    expect(kpi('Ventas de hoy')?.textContent).toContain('vs. martes 9 de jun');
    expect(kpi('Tickets de hoy')?.textContent).toContain('sin cambio');
  });

  it('muestra el tramo del mes anterior en los ingresos del mes', async () => {
    const { kpi } = await montar();

    expect(kpi('Ingresos del mes')?.textContent).toContain('vs. 1–5 may');
  });

  it('marca en alerta los gastos que suben', async () => {
    const { kpi } = await montar();

    expect(kpi('Gastos de hoy')?.querySelector('.ui-kpi__variacion--peligro')).not.toBeNull();
    expect(kpi('Ventas de hoy')?.querySelector('.ui-kpi__variacion--exito')).not.toBeNull();
  });

  it('dibuja la minigráfica de ventas con la serie de 7 días', async () => {
    const { kpi } = await montar();

    expect(kpi('Ventas de hoy')?.querySelector('svg')?.getAttribute('aria-label')).toContain('$10.00');
    expect(kpi('Gastos de hoy')?.querySelector('svg')).toBeNull();
  });

  it('cambia la gráfica al periodo elegido y pide la serie correcta', async () => {
    const { el, periodo, pedirSerie } = await montar();
    expect(el.querySelector('ui-grafica-serie figure')?.getAttribute('aria-label')).toBe('Ventas de los últimos 7 días');
    expect(pedirSerie).not.toHaveBeenCalled();

    await periodo('30 días');
    expect(pedirSerie).toHaveBeenCalledWith('30d');
    expect(el.querySelector('ui-grafica-serie figure')?.getAttribute('aria-label')).toBe('Ventas de los últimos 30 días');
    expect(el.querySelectorAll('ui-grafica-serie time')).toHaveLength(30);

    await periodo('12 meses');
    expect(pedirSerie).toHaveBeenCalledWith('12m');
    expect(el.querySelector('ui-grafica-serie time')?.textContent?.trim()).toBe('jul 2025');
    const presionado = el.querySelector('[role="group"] button[aria-pressed="true"]');
    expect(presionado?.textContent?.trim()).toBe('12 meses');

    await periodo('7 días');
    expect(el.querySelectorAll('ui-grafica-serie time')).toHaveLength(7);
  });

  it('si la serie falla, avisa y el selector vuelve al periodo mostrado', async () => {
    const { el, periodo } = await montar({ serieFalla: true });

    await periodo('30 días');

    expect(el.textContent).toContain('No se pudo cargar la serie de ventas.');
    expect(el.querySelector('[role="group"] button[aria-pressed="true"]')?.textContent?.trim()).toBe('7 días');
    expect(el.querySelectorAll('ui-grafica-serie time')).toHaveLength(7);
  });

  it('ofrece «⋮» con «Ver detalle» en las ventas solo con permiso del reporte', async () => {
    const conPermiso = await montar();
    expect(conPermiso.kpi('Ventas de hoy')?.closest('li')?.querySelector('button[aria-label="Acciones de Ventas de hoy"]')).not.toBeNull();
    expect(conPermiso.kpi('Gastos de hoy')?.closest('li')?.querySelector('button[aria-label^="Acciones"]')).toBeNull();
    TestBed.resetTestingModule();

    const sinPermiso = await montar({ permisos: [] });
    expect(sinPermiso.el.querySelector('button[aria-label^="Acciones de"]')).toBeNull();
    TestBed.resetTestingModule();

    const sinSesion = await montar({ permisos: null });
    expect(sinSesion.el.querySelector('button[aria-label^="Acciones de"]')).toBeNull();
  });
});
