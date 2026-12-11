import { ChangeDetectionStrategy, Component, OnInit, computed, inject } from '@angular/core';
import { CrmAvanzadoService } from '@nianva/domain-crm';
import { KpiComponent } from '@nianva/ui-feedback';
import { SectionComponent } from '@nianva/ui-layout';
import { ReportComponent } from '@nianva/ui-report';

import { ConsultaReporte } from '../../consulta-reporte';
import { metricasReportes } from '../../metricas-reportes';

/**
 * Versión anterior a UI-10.
 * Reporte de solo lectura, sin paginar (ver CrmAvanzadoService.reporte()).
 */
@Component({
  selector: 'nucleo-reporte-crm',
  standalone: true,
  imports: [KpiComponent, ReportComponent, SectionComponent],
  templateUrl: './reporte-crm.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ReporteCrmComponent implements OnInit {
  static readonly metricas = metricasReportes.crm;

  private readonly servicio = inject(CrmAvanzadoService);
  protected readonly consulta = new ConsultaReporte(
    ({ page, rows }) => this.servicio.reportePaginado(page, rows),
    '/crm/reporte/exportar',
  );
  protected readonly datos = computed(() => this.consulta.respuesta()?.data);

  ngOnInit(): void {
    this.consulta.cargar();
  }
}

