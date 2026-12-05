import { TestBed } from '@angular/core/testing';
import { InicioService, type InicioResumenMetricas } from '@nianva/domain-nucleo';
import { CajaService } from '@nianva/domain-tpv';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { InicioComponent } from './inicio.component';

describe('grupos de indicadores de Inicio', () => {
  function montar(datos: Partial<InicioResumenMetricas>) {
    TestBed.configureTestingModule({
      imports: [InicioComponent],
      providers: [
        ...proveedoresDePantalla(),
        { provide: InicioService, useValue: { resumen: () => of({ ranking_variantes: [], apartados_por_vencer: [], ...datos }) } },
        { provide: CajaService, useValue: { actual: () => of({ sesion: null, resumen: null }) } },
      ],
    });
    const fixture = TestBed.createComponent(InicioComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  function seccion(el: HTMLElement, titulo: string) {
    return [...el.querySelectorAll('h2, h3')].find((h2) => h2.textContent?.trim() === titulo)?.parentElement;
  }

  it('agrupa por tema los indicadores publicados, incluidos los valores cero', () => {
    const el = montar({
      ventas_hoy: { cantidad: 1, total: '10.00' },
      ventas_netas_comerciales_mes: '10.00',
      gastos_hoy: '0.00',
      productos_activos: 0,
      alertas_stock_bajo: 0,
      rentabilidad_mes: {
        ingreso_sin_iva: '10.00', costo_neto_ventas: '2.00', utilidad_bruta: '8.00', margen_porcentaje: '80.00',
        merma: '0.00', resultado_despues_merma: '8.00', lineas_sin_costo: 0,
      },
    });

    expect(seccion(el, 'Ventas')?.textContent).toMatch(/Ventas de hoy.*Tickets de hoy.*Ingresos del mes/s);
    expect(seccion(el, 'Inventario')?.textContent).toMatch(/Catálogo activo.*Stock bajo/s);
    expect(seccion(el, 'Gastos')?.textContent).toContain('$0.00');
    expect(seccion(el, 'Rentabilidad del mes')?.textContent).toContain('Utilidad bruta a costo registrado');
  });

  it('oculta los grupos sin datos y conserva el grupo de ventas', () => {
    const el = montar({ ventas_hoy: { cantidad: 1, total: '10.00' }, ventas_netas_comerciales_mes: '10.00' });

    expect(el.textContent).toContain('Ventas de hoy');
    expect(el.textContent).not.toContain('Catálogo activo');
    expect(el.textContent).not.toContain('Stock bajo');
    expect(el.textContent).not.toContain('Gastos de hoy');
    expect(seccion(el, 'Inventario')).toBeUndefined();
    expect(seccion(el, 'Gastos')).toBeUndefined();
    expect(seccion(el, 'Rentabilidad del mes')).toBeUndefined();
  });

  it('usa h3 para los grupos dentro de Resumen del día', () => {
    const el = montar({ ventas_hoy: { cantidad: 0, total: '0.00' }, productos_activos: 0, gastos_hoy: '0.00' });
    const resumen = seccion(el, 'Resumen del día');

    expect(resumen?.querySelector('h2')?.textContent?.trim()).toBe('Resumen del día');
    expect([...resumen?.querySelectorAll('h3') ?? []].map((nodo) => nodo.textContent?.trim())).toEqual([
      'Ventas', 'Inventario', 'Gastos',
    ]);
  });
});
