import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { BadgeComponent, EntidadConEstado } from '@nianva/ui-feedback';

import { DatosComponent } from '../datos/datos.component';
import { Miga, MigasComponent } from '../migas/migas.component';
import { REGISTRO_NAVEGACION, buscarEntrada } from '../navegacion/registro-navegacion';
import { PantallaService } from '../shell/pantalla.service';

export interface MetadatoRegistro {
  etiqueta: string;
  valor: string;
}

/**
 * Cabecera de un registro (UI-20): reemplaza a `ui-page-header` y al `<h2>`
 * suelto. Toma el icono y la ruta del registro de navegacion por `clave`;
 * el titulo es el nombre del registro o "Nuevo ...".
 *
 *   <ui-registro-cabecera
 *     cabecera
 *     clave="productos"
 *     titulo="Aceite de oliva 1 L"
 *     folio="P-001"
 *     estado="activo"
 *     entidadEstado="producto"
 *     [metadatos]="[{ etiqueta: 'Sucursal', valor: 'Centro' }]"
 *   />
 */
@Component({
  selector: 'ui-registro-cabecera',
  standalone: true,
  imports: [BadgeComponent, DatosComponent, MigasComponent],
  templateUrl: './registro-cabecera.component.html',
  styleUrl: './registro-cabecera.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.ui-registro-cabecera--angosta]': 'pantalla.angosta()',
  },
})
export class RegistroCabeceraComponent {
  private readonly registro = inject(REGISTRO_NAVEGACION);
  protected readonly pantalla = inject(PantallaService);

  readonly clave = input.required<string>();
  readonly titulo = input.required<string>();
  readonly folio = input<string | null>(null);
  readonly estado = input<string | null>(null);
  /** Necesario para que `ui-badge` sepa que tono e icono usar. */
  readonly entidadEstado = input<EntidadConEstado | null>(null);
  readonly metadatos = input<readonly MetadatoRegistro[]>([]);
  /** Falso cuando el shell ya pinta las migas de la ruta. */
  readonly mostrarMigas = input(false);

  protected readonly entrada = computed(() => {
    const entrada = buscarEntrada(this.registro, this.clave());

    if (!entrada) {
      throw new Error(
        `ui-registro-cabecera: la clave "${this.clave()}" no esta en el registro de navegacion.`,
      );
    }

    return entrada;
  });

  protected readonly migas = computed<readonly Miga[]>(() => {
    const entrada = this.entrada();

    const migas: Miga[] = [
      { etiqueta: 'Inicio', ruta: '/', icono: 'pi pi-home' },
      { etiqueta: entrada.nombre, ruta: `/${entrada.ruta}` },
      { etiqueta: this.titulo(), ruta: '' },
    ];

    return migas;
  });
}
