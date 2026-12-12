import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { CajaService } from '@nianva/domain-tpv';
import { InicioService, type InicioResumenMetricas } from '@nianva/domain-nucleo';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { InicioComponent } from './inicio.component';

const resumen: InicioResumenMetricas = {
  fecha_corte: '2026-12-11', zona_horaria: 'America/Mexico_City', sucursal_id: 1,
  ventas_hoy: { cantidad: 1, total: '10.00' }, gastos_hoy: '0.00', ventas_netas_comerciales_mes: '10.00',
  rentabilidad_mes: null, productos_activos: 1, alertas_stock_bajo: 0,
  ventas_ultimos_siete_dias: [], apartados_por_vencer: [],
  ranking_variantes: [
    { unidad: { id: 1, nombre: 'Unidad' }, variantes: [
      { variante_id: 1, producto_nombre: 'Playera', variante_nombre: 'M', cantidad_base: '2.000' },
      { variante_id: 2, producto_nombre: 'Playera', variante_nombre: null, cantidad_base: '1.000' },
    ] },
    { unidad: { id: 2, nombre: 'Kilo' }, variantes: [
      { variante_id: 3, producto_nombre: 'Frijol', variante_nombre: null, cantidad_base: '3.000' },
    ] },
  ],
};

describe('Inicio ranking de variantes', () => {
  it('muestra — en null y oculta la columna cuando ninguna fila trae variante', () => {
    TestBed.configureTestingModule({
      imports: [InicioComponent],
      providers: [
        ...proveedoresDePantalla(), provideRouter([]),
        { provide: InicioService, useValue: { resumen: () => of(resumen) } },
        { provide: CajaService, useValue: { actual: () => of({ sesion: null, resumen: null }) } },
      ],
    });
    const fixture = TestBed.createComponent(InicioComponent);
    fixture.detectChanges();
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('—');
    expect((texto.match(/Variante/g) ?? []).length).toBe(1);
  });
});
