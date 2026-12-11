import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { CantidadPipe } from '@nianva/ui-format';

import { MetaListado } from './listado.types';
import { FiltroAplicado } from './filtros.types';

@Component({
  selector: 'ui-filter-bar',
  standalone: true,
  imports: [CantidadPipe, MatButton],
  template: `
    <div class="ui-filter-bar">
      <div class="ui-filter-bar__filtros">
        <ng-content />
      </div>
      @if (secundarios() > 0) {
        <button class="ui-filter-bar__toggle" matButton="text" type="button" (click)="alternarSecundarios()">
          <i class="pi pi-filter" matButtonIcon aria-hidden="true"></i>
          <span>Filtros ({{ secundarios() }})</span>
        </button>
      }
      <div class="ui-filter-bar__secundarios">
        <ng-content select="[secundario]" />
      </div>
      <div class="ui-filter-bar__resumen">
        <span>
          Mostrando {{ inicio() | cantidad }}–{{ fin() | cantidad }} de {{ total() | cantidad }}
          @for (filtro of filtrosAplicados(); track $index) {
            · <span class="ui-filter-bar__chip">{{ filtro.etiqueta }} {{ filtro.valor }}@if (filtro.clave) {<button type="button" [attr.aria-label]="'Quitar filtro ' + filtro.etiqueta" (click)="quitarFiltro.emit(filtro.clave)"><i class="pi pi-times" aria-hidden="true"></i></button>}</span>
          }
        </span>
        @if (hayFiltros()) {
          <button matButton="text" type="button" (click)="limpiar.emit()">
            <i class="pi pi-filter-slash ui-filter-bar__icono-limpiar" matButtonIcon aria-hidden="true"></i>
            <span>Limpiar</span>
          </button>
        }
      </div>
    </div>
  `,
  styleUrl: './filter-bar.component.scss',
  host: {
    '[class.ui-filter-bar--secundarios-abiertos]': 'abiertos()',
  },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilterBarComponent {
  readonly meta = input<MetaListado | null>(null);
  readonly hayFiltros = input(false);
  readonly filtrosAplicados = input<readonly FiltroAplicado[]>([]);
  readonly secundarios = input(0);
  readonly limpiar = output<void>();
  readonly quitarFiltro = output<string>();

  protected readonly abiertos = signal(false);

  protected readonly total = () => this.meta()?.total ?? 0;
  protected readonly inicio = () => {
    const meta = this.meta();
    return meta === null || meta.total === 0 ? 0 : (meta.page - 1) * meta.rows + 1;
  };
  protected readonly fin = () => {
    const meta = this.meta();
    return meta === null ? 0 : Math.min(meta.total, meta.page * meta.rows);
  };

  protected alternarSecundarios(): void {
    this.abiertos.update((abiertos) => !abiertos);
  }
}
