import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  SimpleChanges,
  Output,
  ViewChild,
} from '@angular/core';
import { limitesDe } from '@nianva/api-contrato';
import { DynamicFormComponent, DynamicFormField } from '@nianva/ui-shared';

import { Categoria, CategoriaFormPayload } from '@nianva/domain-inventario';

/** Límites del cuerpo de la petición, leídos del contrato (UI-11b). */
const LIMITES = limitesDe('/categorias', 'post');

/**
 * Reutilizado por la vista de creacion (sin valorInicial, ver
 * CategoriaCrearComponent) y por la pestana General de la vista de
 * registro (con valorInicial, y con `readonly` cuando falta el permiso de
 * editar) -- mismo patron que ClienteFormComponent en Crm.
 * UI19-H7c: alta y edición ahora comparten un registro.
 */
@Component({
  selector: 'nucleo-categoria-form',
  standalone: true,
  imports: [DynamicFormComponent],
  templateUrl: './categoria-form.component.html',
  styleUrl: './categoria-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoriaFormComponent implements OnChanges {
  @Input() valorInicial: Categoria | null = null;
  @Input() submitLabel = 'Guardar';
  @Input() formulario: string | null = null;
  @Input() readonly = false;
  @Input() enviando = false;

  @Output() guardar = new EventEmitter<CategoriaFormPayload>();

  @ViewChild(DynamicFormComponent) private formComponent!: DynamicFormComponent;

  protected fields: DynamicFormField[] = [];

  ngOnChanges(cambios?: SimpleChanges): void {
    if (cambios && this.fields.length > 0 && !cambios['valorInicial']) return;
    this.fields = [
      {
        name: 'nombre',
        label: 'Nombre',
        type: 'text',
        defaultValue: this.valorInicial?.nombre ?? '',
        limite: LIMITES.nombre,
      },
      {
        name: 'descripcion',
        label: 'Descripción',
        type: 'textarea',
        defaultValue: this.valorInicial?.descripcion ?? '',
      },
    ];
  }

  onSubmit(value: Record<string, unknown>): void {
    this.guardar.emit({
      nombre: value['nombre'] as string,
      descripcion: value['descripcion'] as string | null,
    });
  }

  setServerErrors(errors: Record<string, string | string[]>): void {
    this.formComponent.setServerErrors(errors);
  }
}
