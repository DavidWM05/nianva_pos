import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DineroPipe, FORMATO_REGIONAL, FechaPipe } from '@nianva/ui-format';

export interface PuntoSerieReporte {
  fecha: string;
  importe: string | number;
}

@Component({
  selector: 'ui-grafica-serie',
  standalone: true,
  imports: [DineroPipe, FechaPipe],
  templateUrl: './grafica-serie.component.html',
  styleUrl: './grafica-serie.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GraficaSerieComponent {
  readonly titulo = input.required<string>();
  readonly puntos = input.required<readonly PuntoSerieReporte[]>();
  /** UI-22 (UI19-I5): con 'mes', `fecha` es AAAA-MM y la etiqueta es el mes y el año. */
  readonly agrupacion = input<'dia' | 'mes'>('dia');

  private readonly formato = inject(FORMATO_REGIONAL);

  protected readonly barras = computed(() => {
    const montos = this.puntos().map((punto) => Number(punto.importe));
    const maximo = montos.reduce((mayor, monto) => Math.max(mayor, Math.abs(monto)), 0);
    const mensual = this.agrupacion() === 'mes'
      ? new Intl.DateTimeFormat(this.formato.locale, { month: 'short', year: 'numeric', timeZone: 'UTC' })
      : null;
    return this.puntos().map((punto, indice) => ({
      ...punto,
      etiquetaMes: mensual === null ? null : this.etiquetaMes(mensual, punto.fecha),
      negativo: montos[indice] < 0,
      ancho: maximo === 0 ? 0 : Math.abs(montos[indice]) / maximo * 100,
    }));
  });

  private etiquetaMes(formato: Intl.DateTimeFormat, fecha: string): string {
    const [anio, mes] = fecha.split('-').map(Number);
    return formato.format(new Date(Date.UTC(anio, mes - 1, 1))).replace('.', '');
  }
}
