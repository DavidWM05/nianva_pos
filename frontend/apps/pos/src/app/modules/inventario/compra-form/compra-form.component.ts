import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  SimpleChanges,
  Output,
  ViewChild,
  signal,
} from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  CampoComponent,
  InputDineroComponent,
  InputCantidadComponent,
  aplicarErroresServidor,
} from '@nianva/ui-forms';
import { limitesDe } from '@nianva/api-contrato';
import { DynamicFormComponent, DynamicFormField } from '@nianva/ui-shared';

import { ProveedorSimple } from '@nianva/domain-inventario';

import { PrecioSugeridoComponent } from '../precio-sugerido/precio-sugerido.component';
import { ReferenciaPrecio, importeDe } from '../precio-sugerido/precio-sugerido';

/** Límites del cuerpo de la petición, leídos del contrato (UI-11b). */
const LIMITES = limitesDe('/compras', 'post');
/** Este formulario captura una sola linea (`items.0`): sus limites son los de cada elemento. */
const LINEA = LIMITES.items.elemento;

export interface CompraFormValue {
  lote_codigo?: string;
  fecha_caducidad?: string;
  proveedor_id: number;
  cantidad: number;
  precio_compra: number;
  numero_comprobante?: string | null;
}

/**
 * Registra una entrada de stock (compra) para UNA variante -- la variante
 * la decide el componente padre (ver ProductoDetalleComponent) por
 * contexto (que fila de VariantesListComponent disparo la accion), no es
 * un campo de este formulario. `proveedores` llega por @Input (poblado por
 * el padre via CompraService.proveedores()) -- si esta vacio, el select
 * queda sin opciones y el campo requerido bloquea el submit; el padre debe
 * ofrecer "Nuevo proveedor" (ver ProveedorFormComponent) antes de esto.
 */
@Component({
  selector: 'nucleo-compra-form',
  standalone: true,
  imports: [
    PrecioSugeridoComponent,
    DynamicFormComponent,
    ReactiveFormsModule,
    CampoComponent,
    InputDineroComponent,
    InputCantidadComponent,
  ],
  templateUrl: './compra-form.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CompraFormComponent implements OnChanges {
  @Input() manejaLotes = false;
  @Input() submitLabel = 'Registrar compra';
  @Input({ required: true }) proveedores!: ProveedorSimple[];

  @Input() enviando = false;

  /** D18: precio vigente de la variante y su IVA, para comparar el costo de esta compra. */
  @Input() referencia: ReferenciaPrecio | null = null;

  protected precioVigente(): number | null {
    return importeDe(this.referencia?.precio_venta);
  }

  @Output() guardar = new EventEmitter<CompraFormValue>();

  @ViewChild(DynamicFormComponent) private formComponent!: DynamicFormComponent;

  protected readonly numericos = new FormGroup({
    cantidad: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(LINEA.cantidad.minimum),
      Validators.max(LINEA.cantidad.maximum),
    ]),
    precio_compra: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(LINEA.precio_compra.minimum),
    ]),
  });

  protected readonly datosLote = new FormGroup({
    codigo: new FormControl('', { nonNullable: true, validators: [Validators.maxLength(LINEA.lote_codigo.maxLength)] }),
    precision: new FormControl<'dia' | 'mes'>('dia', { nonNullable: true }),
    dia: new FormControl('', { nonNullable: true }),
    mes: new FormControl('', { nonNullable: true }),
  });
  protected readonly errorLote = signal(false);

  protected readonly linea = LINEA;

  protected fields: DynamicFormField[] = [];

  ngOnChanges(cambios?: SimpleChanges): void {
    if (cambios && this.fields.length > 0 && !cambios['proveedores']) return;
    this.fields = [
      {
        name: 'proveedor_id',
        label: 'Proveedor',
        type: 'select',
        required: true,
        options: this.proveedores.map((p) => ({
          label: p.razon_social,
          value: p.id,
        })),
      },
      {
        name: 'numero_comprobante',
        label: 'N° de comprobante (opcional)',
        type: 'text',
        limite: LIMITES.numero_comprobante,
      },
    ];
  }

  onSubmit(value: Record<string, unknown>): void {
    const lote = this.datosLote.getRawValue();
    const codigo = lote.codigo.trim();
    const fecha = lote[lote.precision];
    if (this.manejaLotes && ((!codigo && !fecha) || this.datosLote.invalid)) {
      this.errorLote.set(true);
      return;
    }
    this.errorLote.set(false);
    const valores = this.numericos.getRawValue();
    this.guardar.emit({
      ...value,
      proveedor_id: value['proveedor_id'] as number,
      ...(this.manejaLotes && codigo ? { lote_codigo: codigo } : {}),
      ...(this.manejaLotes && fecha ? { fecha_caducidad: fecha } : {}),
      cantidad: valores.cantidad as number,
      precio_compra: valores.precio_compra as number,
    });
  }

  /**
   * El backend valida `items.*.cantidad`/`items.*.precio_compra`/
   * `proveedor_id` (ver CompraController) -- las claves nested (`items.0.cantidad`)
   * no coinciden con los nombres planos de este formulario, se remapean
   * antes de llegar aqui (ver ProductoDetalleComponent.onGuardarCompra()).
   */
  setServerErrors(errors: Record<string, string | string[]>): void {
    this.formComponent.setServerErrors(errors);
    aplicarErroresServidor(this.numericos, { error: { errors } });
  }
}
