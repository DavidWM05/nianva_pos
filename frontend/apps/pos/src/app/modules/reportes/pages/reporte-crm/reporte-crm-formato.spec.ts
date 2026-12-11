import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { CrmAvanzadoService, ReporteCrm } from '@nianva/domain-crm';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ReporteCrmComponent } from './reporte-crm.component';

// UI-05: puntos con el pipe cantidad y la fecha de envio con fechaHora (es-MX, America/Mexico_City).
describe('ReporteCrmComponent formato por pipe', () => {
  it('muestra los puntos con cantidad', async () => {
    const reporte: ReporteCrm = {
      clientes_por_segmento: { nuevo: 12, frecuente: 30, vip: 8, inactivo: 15 },
      loyalty: { puntos_ganados_total: 15200, puntos_canjeados_total: 4300, puntos_vencidos_total: 1900, saldo_actual_total: 10000 },
    };

    await TestBed.configureTestingModule({
      imports: [ReporteCrmComponent],
      providers: [...proveedoresDePantalla(), provideHttpClient(), { provide: CrmAvanzadoService, useValue: { reportePaginado: vi.fn().mockReturnValue(of({ data: reporte, meta: { page: 1, rows: 25, total: 0, filtros_aplicados: {}, permisos: { exportar: false } } })) } }],
    }).compileComponents();

    const fixture = TestBed.createComponent(ReporteCrmComponent);
    fixture.detectChanges();
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    for (const esperado of ['15,200', '4,300', '1,900', '10,000']) {
      expect(texto, esperado).toContain(esperado);
    }
  });
});
