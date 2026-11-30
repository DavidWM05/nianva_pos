import {
  ChangeDetectionStrategy,
  Component,
  ContentChildren,
  Directive,
  Input,
  QueryList,
  TemplateRef,
  ViewEncapsulation,
  inject,
  input,
  output,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatIconButton } from '@angular/material/button';
import { SkeletonComponent } from '@nianva/ui-feedback';
import { DatosComponent, PantallaService, TarjetaComponent, TarjetasComponent } from '@nianva/ui-layout';

import { EmptyComponent } from '../empty.component';

export type ModoLineas = 'lectura' | 'edicion';

export interface ColumnaLinea {
  campo: string;
  encabezado: string;
  /** Dinero y cantidad van con 'derecha'; texto y descriptivos, a la izquierda. */
  alineacion?: 'izquierda' | 'derecha';
  /** La tarjeta usa la etiqueta de la línea como título y omite esta columna. */
  ocultarEnTarjeta?: boolean;
}

export interface ContextoLinea<T> {
  $implicit: T;
  indice: number;
}

/**
 * Declara la plantilla de una celda. La pantalla decide como se ve cada
 * columna; `ui-lineas` solo pinta los encabezados y pasa la fila y el indice.
 *
 *   <ng-template uiLineaCelda="producto" let-linea>
 *     {{ linea.producto }}
 *   </ng-template>
 */
@Directive({
  selector: 'ng-template[uiLineaCelda]',
  standalone: true,
})
export class LineaCeldaDirectiva {
  @Input({ required: true, alias: 'uiLineaCelda' }) campo!: string;

  readonly template = inject<TemplateRef<ContextoLinea<unknown>>>(TemplateRef);
}

/**
 * Tabla de lineas de un documento (UI-20). En edicion agrega una fila arriba
 * para el buscador y la cantidad, y un boton Quitar por linea. En pantalla
 * angosta cada linea es una tarjeta (UI-04).
 *
 *   <ui-lineas
 *     lineas
 *     [columnas]="columnas"
 *     [filas]="lineas"
 *     modo="edicion"
 *     [etiquetaLinea]="etiquetaLinea"
 *     (quitar)="quitarLinea($event)"
 *   >
 *     <ng-template uiLineaCelda="producto" let-linea>{{ linea.producto }}</ng-template>
 *     <div agregar>...</div>
 *   </ui-lineas>
 */
@Component({
  selector: 'ui-lineas',
  standalone: true,
  imports: [
    DatosComponent,
    EmptyComponent,
    MatIconButton,
    NgTemplateOutlet,
    SkeletonComponent,
    TarjetaComponent,
    TarjetasComponent,
  ],
  templateUrl: './lineas.component.html',
  styleUrl: './lineas.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ui-lineas--angosta]': 'pantalla.angosta()',
    '[class.ui-lineas--edicion]': "modo() === 'edicion'",
  },
})
export class LineasComponent<T extends object> {
  protected readonly pantalla = inject(PantallaService);

  readonly columnas = input.required<readonly ColumnaLinea[]>();
  readonly filas = input.required<readonly T[]>();
  readonly modo = input<ModoLineas>('lectura');
  readonly cargando = input(false);
  readonly titulo = input('Líneas del documento');
  readonly etiquetaLinea = input<(fila: T, indice: number) => string>(
    (_fila, indice) => `Línea ${indice + 1}`,
  );

  readonly quitar = output<{ fila: T; indice: number }>();

  @ContentChildren(LineaCeldaDirectiva) private celdas?: QueryList<LineaCeldaDirectiva>;

  protected plantilla(campo: string): TemplateRef<ContextoLinea<unknown>> | null {
    return this.celdas?.find((celda) => celda.campo === campo)?.template ?? null;
  }

  protected contexto(fila: T, indice: number): ContextoLinea<T> {
    return { $implicit: fila, indice };
  }

  protected etiqueta(fila: T, indice: number): string {
    return this.etiquetaLinea()(fila, indice);
  }

  protected quitarLinea(fila: T, indice: number): void {
    this.quitar.emit({ fila, indice });
  }
}
