import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  ViewChild,
} from '@angular/core';
import { Validators } from '@angular/forms';
import { limitesDe } from '@nianva/api-contrato';
import { DynamicFormComponent, DynamicFormField } from '@nianva/ui-shared';

import { Cliente, ClienteFormPayload } from '@nianva/domain-crm';

/** Límites del cuerpo de la petición, leídos del contrato (UI-11b). */
const LIMITES = limitesDe('/clientes', 'post');

/**
 * Reutilizado por la vista de creacion (sin valorInicial, ver
 * ClienteCrearComponent) y por la pestana General de la vista de registro
 * (con valorInicial, y con `readonly` cuando falta el permiso de editar) --
 * mismos campos, mismas validaciones, un solo lugar que las declara.
 *
 * Correccion UI-20: alta y edicion comparten el cuerpo de ClientesRegistroComponent;
 * ya no hay pestana General. El Guardar de la barra se asocia con `formulario`.
 */
@Component({
  selector: 'nucleo-cliente-form',
  standalone: true,
  imports: [DynamicFormComponent],
  templateUrl: './cliente-form.component.html',
  styleUrl: './cliente-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ClienteFormComponent implements OnChanges {
  @Input() valorInicial: Cliente | null = null;
  @Input() submitLabel = 'Guardar';
  /** Id del formulario para que el Guardar de la barra de ui-registro lo envie. */
  @Input() formulario: string | null = null;
  @Input() enviando = false;
  /** Modo visualizar (ver el reporte del punto 1): mismo formulario, deshabilitado, sin boton de guardar. */
  @Input() readonly = false;

  @Output() guardar = new EventEmitter<ClienteFormPayload>();

  @ViewChild(DynamicFormComponent) private formComponent!: DynamicFormComponent;

  protected fields: DynamicFormField[] = [];

  ngOnChanges(): void {
    this.fields = [
      {
        name: 'nombre',
        label: 'Nombre',
        type: 'text',
        defaultValue: this.valorInicial?.nombre ?? '',
        limite: LIMITES.nombre,
      },
      {
        name: 'documento_fiscal',
        label: 'Documento fiscal',
        type: 'text',
        defaultValue: this.valorInicial?.documento_fiscal ?? '',
        limite: LIMITES.documento_fiscal,
      },
      {
        name: 'telefono',
        label: 'Teléfono',
        type: 'text',
        defaultValue: this.valorInicial?.telefono ?? '',
        limite: LIMITES.telefono,
      },
      {
        name: 'correo',
        label: 'Correo',
        type: 'text',
        validators: [Validators.email],
        defaultValue: this.valorInicial?.correo ?? '',
        limite: LIMITES.correo,
      },
      {
        name: 'direccion',
        label: 'Dirección',
        type: 'textarea',
        defaultValue: this.valorInicial?.direccion ?? '',
      },
      {
        name: 'limite_credito',
        label: 'Límite de crédito',
        type: 'number',
        defaultValue: this.valorInicial?.limite_credito == null ? null : Number(this.valorInicial.limite_credito),
        limite: LIMITES.limite_credito,
      },
      {
        name: 'dias_credito',
        label: 'Días de crédito (30 si se deja vacío)',
        type: 'number',
        defaultValue: this.valorInicial?.dias_credito ?? null,
        limite: LIMITES.dias_credito,
      },
    ];
  }

  onSubmit(value: Record<string, unknown>): void {
    const limite = value['limite_credito'];
    const dias = value['dias_credito'];
    this.guardar.emit({
      ...(limite != null && limite !== '' || this.valorInicial?.limite_credito != null
        ? { limite_credito: limite == null || limite === '' ? null : Number(limite) }
        : {}),
      ...(dias != null && dias !== '' || this.valorInicial?.dias_credito != null
        ? { dias_credito: dias == null || dias === '' ? null : Number(dias) }
        : {}),
      nombre: String(value['nombre'] ?? ''),
      documento_fiscal: value['documento_fiscal'] as string | null,
      telefono: value['telefono'] as string | null,
      correo: value['correo'] as string | null,
      direccion: value['direccion'] as string | null,
    });
  }

  setServerErrors(errors: Record<string, string | string[]>): void {
    this.formComponent.setServerErrors(errors);
  }
}
