import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { CantidadPipe, DineroPipe, FORMATO_REGIONAL, PorcentajePipe } from '@nianva/ui-format';

import { SkeletonComponent } from '../skeleton/skeleton.component';

export type FormatoKpi = 'dinero' | 'cantidad' | 'porcentaje' | 'texto';
export type TonoVariacion = 'exito' | 'peligro' | 'neutro';

export interface ComparacionKpi {
  readonly variacion: number | null;
  readonly etiqueta: string;
  readonly subirEsBueno: boolean;
}

@Component({
  selector: 'ui-kpi',
  standalone: true,
  imports: [CantidadPipe, DineroPipe, PorcentajePipe, SkeletonComponent],
  providers: [CantidadPipe, DineroPipe, PorcentajePipe],
  templateUrl: './kpi.component.html',
  styleUrl: './kpi.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KpiComponent {
  readonly etiqueta = input.required<string>();
  readonly valor = input<number | string | null>(null);
  readonly formato = input<FormatoKpi>('texto');
  readonly unidad = input('');
  readonly unidadPlural = input('');
  readonly variacion = input<number | null>(null);
  readonly comparacion = input<ComparacionKpi | null>(null);
  readonly serie = input<readonly number[] | null>(null);
  readonly cargando = input(false);

  private readonly dinero = inject(DineroPipe);
  private readonly cantidad = inject(CantidadPipe);
  private readonly porcentaje = inject(PorcentajePipe);
  private readonly enteroRegional = new Intl.NumberFormat(inject(FORMATO_REGIONAL).locale, { maximumFractionDigits: 0 });

  protected readonly detalleComparacion = computed(() => {
    const comparacion = this.comparacion();
    if (!comparacion || comparacion.variacion === null) return null;

    const { variacion, etiqueta, subirEsBueno } = comparacion;
    const entero = Math.round(Math.abs(variacion));
    if (entero === 0) {
      return { texto: 'sin cambio', icono: 'pi pi-minus', tono: 'neutro', etiqueta };
    }
    const sube = variacion > 0;
    return {
      texto: (sube ? '+' : '−') + this.enteroRegional.format(entero) + ' %',
      icono: sube ? 'pi pi-arrow-up' : 'pi pi-arrow-down',
      tono: sube === subirEsBueno ? 'exito' : 'peligro',
      etiqueta,
    };
  });

  protected readonly minigrafica = computed(() => {
    const serie = this.serie();
    if (!serie?.length) return null;

    const minimo = Math.min(...serie);
    const maximo = Math.max(...serie);
    const rango = maximo - minimo;
    const puntos = serie.map((valor, indice) => ({
      x: serie.length === 1 ? 50 : 2 + 96 * indice / (serie.length - 1),
      y: rango === 0 ? 14 : 26 - 24 * (valor - minimo) / rango,
    }));
    return {
      puntoUnico: puntos.length === 1 ? puntos[0] : null,
      linea: puntos.map(({ x, y }) => x + ',' + y).join(' '),
      descripcion: 'Rango: ' + this.formatearExtremo(minimo) + ' a ' + this.formatearExtremo(maximo),
    };
  });

  private formatearExtremo(valor: number): string {
    switch (this.formato()) {
      case 'dinero': return this.dinero.transform(valor);
      case 'cantidad': return this.cantidad.transform(valor, this.unidad(), this.unidadPlural() || undefined);
      case 'porcentaje': return this.porcentaje.transform(valor);
      default: return String(valor);
    }
  }

  protected readonly usaUnidadPlural = computed(() => {
    const valor = this.valor();
    return this.unidadPlural().trim() !== '' && valor !== null && valor !== '' && Number.isFinite(Number(valor));
  });

  protected readonly unidadElegida = computed(() => (Number(this.valor()) === 1 ? this.unidad() : this.unidadPlural()));

  protected readonly tonoVariacion = computed<TonoVariacion>(() => {
    const variacion = this.variacion();

    if (variacion === null || variacion === 0) {
      return 'neutro';
    }

    return variacion > 0 ? 'exito' : 'peligro';
  });

  protected readonly iconoVariacion = computed(() => {
    const variacion = this.variacion();

    if (variacion === null || variacion === 0) {
      return 'pi pi-minus';
    }

    return variacion > 0 ? 'pi pi-arrow-up' : 'pi pi-arrow-down';
  });

  protected readonly textoVariacion = computed(() => {
    const variacion = this.variacion();

    if (variacion === null) {
      return null;
    }

    if (variacion === 0) {
      return '0%';
    }

    return `${variacion > 0 ? '+' : ''}${variacion}%`;
  });

  protected readonly ariaVariacion = computed(() => {
    const variacion = this.variacion();

    if (variacion === null) {
      return null;
    }

    if (variacion === 0) {
      return 'Sin variación';
    }

    return `${variacion > 0 ? 'Subió' : 'Bajó'} ${Math.abs(variacion)} puntos porcentuales`;
  });
}
