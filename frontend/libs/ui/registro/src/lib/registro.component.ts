import { ChangeDetectionStrategy, Component, computed, inject, input, output } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { SkeletonComponent } from '@nianva/ui-feedback';
import { BtnEnviarComponent } from '@nianva/ui-forms';

import {
  EstadoPagina,
  FormActionsComponent,
  FormaPagina,
  PageComponent,
  PantallaService,
} from '@nianva/ui-layout';

export type VarianteRegistro = 'maestro' | 'documento';
export type ModoRegistro = 'lectura' | 'edicion';

/**
 * Armazon de un registro (UI-20). Una sola pantalla sirve para leer y editar:
 * `/:id` se abre en lectura con Editar y `/nuevo` usa el mismo componente en
 * edicion.
 *
 *   <ui-registro variante="documento" modo="lectura" [puedeEditar]="true" (editar)="editar()">
 *     <ui-registro-cabecera cabecera ... />
 *     <ui-section cuerpo titulo="Datos">...</ui-section>
 *     <ui-lineas lineas ... />
 *     <ui-totales totales ... />
 *   </ui-registro>
 */
@Component({
  selector: 'ui-registro',
  standalone: true,
  imports: [BtnEnviarComponent, FormActionsComponent, MatButton, PageComponent, SkeletonComponent],
  templateUrl: './registro.component.html',
  styleUrl: './registro.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ui-registro--ancho]': 'pantalla.desdeLg()',
    '[class.ui-registro--documento]': "variante() === 'documento'",
    '[class.ui-registro--maestro]': "variante() === 'maestro'",
  },
})
export class RegistroComponent {
  readonly variante = input<VarianteRegistro>('maestro');
  readonly modo = input<ModoRegistro>('lectura');
  readonly estado = input<EstadoPagina>('listo');
  readonly puedeEditar = input(false);
  readonly enviando = input(false);
  readonly formulario = input<string | null>(null);
  readonly guardarDeshabilitado = input(false);
  /** Un registro nuevo no tiene pestanas ni acciones extra: aun no se ha guardado. */
  readonly nuevo = input(false);

  readonly editar = output<void>();
  readonly guardar = output<void>();
  readonly cancelar = output<void>();
  /** UI-18: la pantalla vuelve a pedir los datos cuando falla la carga. */
  readonly reintentar = output<void>();

  protected readonly pantalla = inject(PantallaService);
  protected readonly forma = computed<FormaPagina>(() =>
    this.variante() === 'maestro' ? 'formulario' : 'detalle',
  );
}
