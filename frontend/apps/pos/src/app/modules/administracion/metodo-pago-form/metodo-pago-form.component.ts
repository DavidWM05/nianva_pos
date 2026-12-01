import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, SimpleChanges, Output, ViewChild } from '@angular/core';
import { limitesDe } from '@nianva/api-contrato';
import { DynamicFormComponent, DynamicFormField } from '@nianva/ui-shared';

import { MetodoPagoAdmin, MetodoPagoFormPayload } from '@nianva/domain-administracion';

/** Límites del cuerpo de la petición, leídos del contrato (UI-11b). */
const LIMITES = limitesDe('/metodos-pago', 'post');

const OPCIONES_TIPO: { label: string; value: string }[] = [
  { label: 'Efectivo', value: 'efectivo' },
  { label: 'Tarjeta', value: 'tarjeta' },
  { label: 'Transferencia', value: 'transferencia' },
  { label: 'Digital', value: 'digital' },
  { label: 'Otro', value: 'otro' },
];

/**
 * Reutilizado por la vista de creacion (sin valorInicial, ver
 * MetodoPagoCrearComponent) y por la pestana General de la vista de
 * registro. `readonly` se activa tanto por falta de permiso como por ser
 * una fila del catalogo global (es_global) -- ver
 * MetodoPagoDetalleComponent, que decide cual de las dos razones mostrar.
 * UI19-H7c: alta y edición ahora comparten un registro.
 */
@Component({
  selector: 'nucleo-metodo-pago-form',
  standalone: true,
  imports: [DynamicFormComponent],
  templateUrl: './metodo-pago-form.component.html',
  styleUrl: './metodo-pago-form.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MetodoPagoFormComponent implements OnChanges {
  @Input() valorInicial: MetodoPagoAdmin | null = null;
  @Input() submitLabel = 'Guardar';
  @Input() formulario: string | null = null;
  @Input() readonly = false;
  @Input() enviando = false;

  @Output() guardar = new EventEmitter<MetodoPagoFormPayload>();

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
        name: 'tipo',
        label: 'Tipo',
        type: 'select',
        required: true,
        options: OPCIONES_TIPO,
        defaultValue: this.valorInicial?.tipo ?? 'efectivo',
      },
      {
        name: 'incluir_en_financiero',
        label: 'Incluir en el corte financiero',
        type: 'checkbox',
        defaultValue: this.valorInicial?.incluir_en_financiero ?? true,
      },
    ];
  }

  onSubmit(value: Record<string, unknown>): void {
    this.guardar.emit(value as unknown as MetodoPagoFormPayload);
  }

  setServerErrors(errors: Record<string, string | string[]>): void {
    this.formComponent.setServerErrors(errors);
  }
}
