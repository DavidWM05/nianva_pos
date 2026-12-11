import { provideHttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { CrmAvanzadoService, ReporteCrm } from '@nianva/domain-crm';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ReporteCrmComponent } from './reporte-crm.component';

describe('ReporteCrmComponent', () => {
  let fixture: ComponentFixture<ReporteCrmComponent>;
  let crmAvanzadoService: { reportePaginado: ReturnType<typeof vi.fn> };

  const reporte: ReporteCrm = {
    clientes_por_segmento: { nuevo: 12, frecuente: 30, vip: 8, inactivo: 15 },
    loyalty: { puntos_ganados_total: 15200, puntos_canjeados_total: 4300, puntos_vencidos_total: 900, saldo_actual_total: 10000 },
  };

  async function crearComponente(): Promise<void> {
    crmAvanzadoService = { reportePaginado: vi.fn().mockReturnValue(of({ data: reporte, meta: { page: 1, rows: 25, total: 0, filtros_aplicados: {}, permisos: { exportar: false } } })) };

    await TestBed.configureTestingModule({
      imports: [ReporteCrmComponent],
      providers: [...proveedoresDePantalla(), provideHttpClient(), { provide: CrmAvanzadoService, useValue: crmAvanzadoService }],
    }).compileComponents();

    fixture = TestBed.createComponent(ReporteCrmComponent);
    fixture.detectChanges();
  }

  it('carga el reporte al iniciar y muestra segmentos y loyalty', async () => {
    await crearComponente();

    expect(crmAvanzadoService.reportePaginado).toHaveBeenCalledTimes(1);
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('12');
    expect(texto).toContain('15,200');
  });
});
