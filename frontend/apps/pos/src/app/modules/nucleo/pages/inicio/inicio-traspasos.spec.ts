import { TestBed } from '@angular/core/testing';
import { InicioService, type InicioResumenMetricas } from '@nianva/domain-nucleo';
import { Sesion, SesionActualService } from '@nianva/domain-sesion';
import proJson from '@nianva/domain-sesion/fixtures/pro.json';
import { CajaService } from '@nianva/domain-tpv';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { InicioComponent } from './inicio.component';

// C4: la tarjeta «Traspasos por recibir». El servidor solo manda el conteo con la concesión
// multisucursal y el permiso inventario.recibir_traspaso; la tarjeta lleva al listado filtrado por
// los traspasos en tránsito hacia la sucursal del usuario.

function resumen(traspasos?: number): InicioResumenMetricas {
  return {
    fecha_corte: '2026-12-07',
    zona_horaria: 'America/Mexico_City',
    sucursal_id: 301,
    ventas_hoy: { cantidad: 0, total: '0.00' },
    gastos_hoy: '0.00',
    ventas_netas_comerciales_mes: '0.00',
    rentabilidad_mes: null,
    productos_activos: 0,
    alertas_stock_bajo: 0,
    ventas_ultimos_siete_dias: [],
    ranking_variantes: [],
    apartados_por_vencer: [],
    ...(traspasos === undefined ? {} : { traspasos_por_recibir: traspasos }),
  };
}

function render(traspasos?: number): HTMLElement {
  TestBed.configureTestingModule({
    imports: [InicioComponent],
    providers: [
      ...proveedoresDePantalla(),
      { provide: InicioService, useValue: { resumen: () => of(resumen(traspasos)) } },
      { provide: CajaService, useValue: { actual: () => of({ sesion: null, resumen: null }) } },
    ],
  });
  TestBed.inject(SesionActualService).establecer({
    ...proJson.data, tpv: proJson.data.tpv as Sesion['tpv'], licencia: proJson.data.licencia as Sesion['licencia'],
  });
  const fixture = TestBed.createComponent(InicioComponent);
  fixture.detectChanges();

  return fixture.nativeElement as HTMLElement;
}

describe('Inicio: traspasos por recibir', () => {
  it('muestra el conteo y lleva a los traspasos en tránsito hacia mi sucursal', () => {
    const vista = render(2);
    const tarjeta = Array.from(vista.querySelectorAll('ui-kpi')).find((kpi) => kpi.textContent?.includes('Traspasos por recibir'));

    expect(tarjeta?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Traspasos por recibir 2');
    const enlace = tarjeta?.closest('a');
    expect(enlace?.getAttribute('href')).toBe('/inventario/traspasos?filtro_estado=en_transito&filtro_sucursal_destino_id=301');
  });

  it('con cero también se muestra: el usuario sabe que no espera mercancía', () => {
    expect(render(0).textContent).toContain('Traspasos por recibir');
  });

  it('sin el dato del servidor no hay tarjeta', () => {
    expect(render().textContent).not.toContain('Traspasos por recibir');
  });
});
