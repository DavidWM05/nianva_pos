import { CommonModule } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ContentChildren,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  QueryList,
  SimpleChanges,
  ViewEncapsulation,
  inject,
  input,
} from '@angular/core';
import { FormBuilder, FormGroup, NgControl, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { MatButton } from '@angular/material/button';
import { MatCheckbox } from '@angular/material/checkbox';
import { provideNativeDateAdapter } from '@angular/material/core';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { conUmbral } from '@nianva/ui-feedback';
import { FormActionsComponent } from '@nianva/ui-layout';

import { DynamicFormField } from './dynamic-form.types';

/**
 * Constructor de formularios con validacion consistente: dado un arreglo
 * de DynamicFormField, arma un FormGroup (Reactive Forms) y renderiza el
 * control correspondiente a cada `type`. El mensaje de error
 * (errorFor) sigue siempre el mismo patron sin importar el tipo de campo
 * -- ningun modulo futuro necesita reinventar su propio bloque de
 * validacion.
 *
 * Campos proyectados (50g): lo que la pantalla pone entre las etiquetas
 * (`<nucleo-dynamic-form>...</nucleo-dynamic-form>`) se pinta dentro del
 * `<form>`, despues de los campos y antes del boton -- para controles que
 * no encajan en `fields` (un select multiple, un checklist). Reglas:
 *   - si un control proyectado (`ngModel`/`formControl`) es invalido, el
 *     formulario NO se envia; se marca como tocado igual que los propios;
 *   - su valor no viaja en `formSubmit`: la pantalla lo agrega al payload;
 *   - `readonly` NO lo deshabilita: lo hace la pantalla;
 *   - para verse igual que los campos propios, puede usar las clases
 *     `dynamic-form__field` (contenedor), `dynamic-form__material`
 *     (mat-form-field) y `dynamic-form__control` (input nativo).
 */
@Component({
  selector: 'nucleo-dynamic-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatButton,
    MatCheckbox,
    MatDatepickerModule,
    MatFormFieldModule,
    MatSelectModule,
    FormActionsComponent,
  ],
  // Las fechas entran y salen como Date, igual que antes.
  providers: [provideNativeDateAdapter()],
  templateUrl: './dynamic-form.component.html',
  styleUrl: './dynamic-form.component.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DynamicFormComponent implements OnChanges {
  @Input({ required: true }) fields: DynamicFormField[] = [];
  @Input() submitLabel = 'Guardar';
  @Input() formulario: string | null = null;
  /**
   * Modo "visualizar": todo el formulario queda deshabilitado (ningun
   * control editable) y el boton de submit no se renderiza -- para cuando
   * el usuario puede VER una entidad pero no tiene permiso de editarla.
   * Es el mismo formulario que en modo edicion, nunca una plantilla
   * aparte (ver el reporte). Independiente de `field.readonly`, que
   * deshabilita solo un campo puntual (ej. codigo de barras autogenerado).
   */
  @Input() readonly = false;
  /**
   * La pantalla esta esperando la respuesta del envio: el boton queda deshabilitado con
   * `aria-busy` y, pasado el umbral, muestra su indicador (UI-18). Mientras tanto no se emite
   * otro `formSubmit`.
   */
  readonly enviando = input(false);
  protected readonly mostrarIndicador = conUmbral(this.enviando);

  @Output() formSubmit = new EventEmitter<Record<string, unknown>>();

  /** Controles que la pantalla proyecta (ver la nota de la clase); no son parte de `form`. */
  @ContentChildren(NgControl, { descendants: true }) private controlesProyectados?: QueryList<NgControl>;

  private readonly fb = inject(FormBuilder);

  form: FormGroup = this.fb.group({});

  ngOnChanges(cambios?: SimpleChanges): void {
    // Solo `fields` y `readonly` definen el formulario. Rehacerlo por `enviando` borraba lo
    // escrito y el error del servidor al llegar la respuesta (50j).
    if (!cambios || cambios['fields'] || cambios['readonly']) {
      this.buildForm();
    }
  }

  /**
   * Campo condicional (dependsOn): visible solo cuando el control del que
   * depende tiene uno de los valores esperados. Se llama tambien desde el
   * template (`@if (esVisible(field))`), asi que debe ser barato.
   */
  esVisible(field: DynamicFormField): boolean {
    if (!field.dependsOn) {
      return true;
    }

    const valorActual = this.form.get(field.dependsOn.field)?.value;

    return field.dependsOn.values.includes(valorActual);
  }

  /**
   * UI-11b: los limites del contrato (`field.limite`) se vuelven las propiedades de siempre del
   * campo, sin pisar las que el campo ya declara. Asi la plantilla y `errorFor()` no cambian.
   */
  private conLimite(field: DynamicFormField): DynamicFormField {
    const limite = field.limite;
    if (!limite) {
      return field;
    }

    return {
      ...field,
      required: field.required ?? limite.requerido,
      maxLength: field.maxLength ?? limite.maxLength,
      min: field.min ?? limite.minimum,
      max: field.max ?? limite.maximum,
      decimales: field.decimales ?? limite.decimales,
    };
  }

  /** `step` del input numerico: 0.01 para 2 decimales; sin decimales declarados, el del navegador. */
  protected pasoDe(field: DynamicFormField): string | null {
    return field.decimales === undefined ? null : field.decimales === 0 ? '1' : `0.${'0'.repeat(field.decimales - 1)}1`;
  }

  private buildForm(): void {
    const controls: Record<string, unknown> = {};
    this.fields = this.fields.map((field) => this.conLimite(field));

    for (const field of this.fields) {
      const validators = [...(field.validators ?? [])];
      if (field.required) {
        // No Validators.required liso: si el campo esta oculto (otro tipo
        // de regla, por ejemplo) no debe bloquear el submit solo porque
        // esta vacio -- ver dependsOn en dynamic-form.types.ts.
        validators.push(this.requeridoSiVisible(field));
      }
      if (field.maxLength !== undefined) {
        validators.push(Validators.maxLength(field.maxLength));
      }
      if (field.min !== undefined) {
        validators.push(Validators.min(field.min));
      }
      if (field.max !== undefined) {
        validators.push(Validators.max(field.max));
      }
      if (field.decimales !== undefined) {
        validators.push(DynamicFormComponent.maximoDecimales(field.decimales));
      }
      controls[field.name] = [
        { value: field.defaultValue ?? null, disabled: this.readonly || field.readonly === true },
        validators,
      ];
    }

    this.form = this.fb.group(controls);
    this.revalidarDependientesAlCambiar();
  }

  /** Error `decimales` si el numero trae mas cifras decimales de las que acepta el campo. */
  private static maximoDecimales(decimales: number): ValidatorFn {
    return (control) => {
      const valor: unknown = control.value;
      if (valor === null || valor === undefined || valor === '') {
        return null;
      }
      const fraccion = String(valor).split('.')[1] ?? '';

      return fraccion.length > decimales ? { decimales: { decimales } } : null;
    };
  }

  private requeridoSiVisible(field: DynamicFormField): ValidatorFn {
    return (control) => (this.esVisible(field) ? Validators.required(control) : null);
  }

  /**
   * Cambiar el campo del que depende uno condicional no revalida el
   * dependiente por si solo (Angular solo re-evalua un control cuando SU
   * PROPIO valor cambia) -- se fuerza aqui para que required-si-visible
   * reaccione de inmediato al cambiar, por ejemplo, `tipo`.
   */
  private revalidarDependientesAlCambiar(): void {
    const dependientes = this.fields.filter((f) => f.dependsOn);
    const disparadores = new Set(dependientes.map((f) => f.dependsOn!.field));

    for (const disparador of disparadores) {
      this.form.get(disparador)?.valueChanges.subscribe(() => {
        for (const dependiente of dependientes.filter((f) => f.dependsOn!.field === disparador)) {
          this.form.get(dependiente.name)?.updateValueAndValidity({ emitEvent: false });
        }
      });
    }
  }

  errorFor(field: DynamicFormField): string | null {
    const control = this.form.get(field.name);
    if (!control || !control.touched || control.valid) {
      return null;
    }
    if (control.hasError('server')) {
      return control.getError('server');
    }
    if (control.hasError('required')) {
      return `${field.label} es obligatorio.`;
    }
    if (control.hasError('email')) {
      return 'Correo invalido.';
    }
    if (control.hasError('minlength')) {
      return `Debe tener al menos ${control.getError('minlength').requiredLength} caracteres.`;
    }
    if (control.hasError('maxlength')) {
      return `No puede tener más de ${control.getError('maxlength').requiredLength} caracteres.`;
    }
    if (control.hasError('min') && control.hasError('max')) {
      // No deberia ocurrir a la vez (un valor no puede ser < min y > max),
      // pero por si acaso se cubre con el mismo mensaje de rango.
      return `Debe estar entre ${control.getError('min').min} y ${control.getError('max').max}.`;
    }
    if (control.hasError('min')) {
      return `Debe ser mayor o igual a ${control.getError('min').min}.`;
    }
    if (control.hasError('max')) {
      return `Debe ser menor o igual a ${control.getError('max').max}.`;
    }
    if (control.hasError('decimales')) {
      return `Admite como máximo ${control.getError('decimales').decimales} decimales.`;
    }
    return 'Valor invalido.';
  }

  onSubmit(): void {
    if (this.enviando()) {
      return;
    }

    // Un error del servidor describe el envio anterior: si se queda, un campo que el usuario no
    // edito (el correo tras "credenciales no validas") bloquea el reenvio para siempre (50j).
    for (const control of Object.values(this.form.controls)) {
      if (control.hasError('server')) {
        control.updateValueAndValidity();
      }
    }

    this.form.markAllAsTouched();
    const proyectados = this.controlesProyectados?.toArray() ?? [];
    proyectados.forEach((proyectado) => proyectado.control?.markAsTouched());
    const proyectadosValidos = proyectados.every((proyectado) => proyectado.control?.invalid !== true);

    if (this.form.valid && proyectadosValidos) {
      // getRawValue() (no .value): un campo deshabilitado -- por
      // `readonly` global o `field.readonly` puntual -- NO aparece en
      // .value, pero su valor (ej. un codigo_barras autogenerado que el
      // usuario no toco) sigue siendo parte del registro.
      this.formSubmit.emit(this.form.getRawValue());
    }
  }

  /**
   * Vuelca errores de validacion del backend (422) sobre los controles
   * correspondientes -- para que se muestren con el mismo `errorFor()` que
   * cualquier error de validacion local, sin que el consumidor tenga que
   * armar su propio bloque de errores de servidor por separado.
   */
  setServerErrors(errors: Record<string, string | string[]>): void {
    for (const [name, message] of Object.entries(errors)) {
      const control = this.form.get(name);
      if (control) {
        control.setErrors({ server: Array.isArray(message) ? message[0] : message });
        control.markAsTouched();
      }
    }
  }
}
