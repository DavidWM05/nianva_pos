import { ChangeDetectionStrategy, Component, effect, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LineaCeldaDirectiva, LineasComponent } from '@nianva/ui-data';
import { CantidadPipe, DineroPipe } from '@nianva/ui-format';
import { BtnEnviarComponent } from '@nianva/ui-forms';
import { SectionComponent } from '@nianva/ui-layout';
import { leerErrorNegocio, mensajeError } from '@nianva/ui-shared';
import { PrecioEscalonService, type PrecioEscalon } from '@nianva/domain-precios';
import { finalize } from 'rxjs';

interface FilaEscalon {
  cantidad_minima: number | null;
  precio: number | null;
}

@Component({
  selector: 'nucleo-mayoreo-variante',
  imports: [FormsModule, LineasComponent, LineaCeldaDirectiva, CantidadPipe, DineroPipe, BtnEnviarComponent, SectionComponent],
  templateUrl: './mayoreo-variante.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MayoreoVarianteComponent {
  private readonly servicio = inject(PrecioEscalonService);
  readonly varianteId = input.required<number>();
  readonly editable = input(false);

  protected readonly filas = signal<FilaEscalon[]>([]);
  protected readonly errores = signal<Record<number, string>>({});
  protected readonly mensaje = signal('');
  protected readonly cargando = signal(true);
  protected readonly cargado = signal(false);
  protected readonly enviando = signal(false);
  protected readonly columnas = [
    { campo: 'cantidad_minima', encabezado: 'Cantidad mínima' },
    { campo: 'precio', encabezado: 'Precio unitario' },
  ];

  constructor() {
    effect((limpiar) => {
      const id = this.varianteId();
      this.cargando.set(true);
      this.cargado.set(false);
      this.mensaje.set('');
      this.errores.set({});
      const consulta = this.servicio.listar(id).pipe(finalize(() => this.cargando.set(false))).subscribe({
        next: escalones => {
          this.cargarFilas(escalones);
          this.cargado.set(true);
        },
        error: error => this.mensaje.set(mensajeError(error, 'No se pudieron cargar los escalones.')),
      });
      limpiar(() => consulta.unsubscribe());
    });
  }

  protected agregar(): void {
    this.filas.update(filas => [...filas, { cantidad_minima: null, precio: null }]);
    this.errores.set({});
  }

  protected quitar(indice: number): void {
    this.filas.update(filas => filas.filter((_, i) => i !== indice));
    this.errores.set({});
  }

  protected cambiar(indice: number, campo: keyof FilaEscalon, valor: number | null): void {
    this.filas.update(filas => filas.map((fila, i) => i === indice ? { ...fila, [campo]: valor } : fila));
    this.errores.set({});
    this.mensaje.set('');
  }

  protected guardar(): void {
    if (!this.editable() || !this.cargado() || this.enviando()) return;
    const errores: Record<number, string> = {};
    const escalones = this.filas().flatMap((fila, i) => {
      const { cantidad_minima, precio } = fila;
      if (cantidad_minima === null || cantidad_minima <= 1) {
        errores[i] = 'La cantidad debe ser mayor que 1.';
      } else if (precio === null || precio <= 0) {
        errores[i] = 'El precio debe ser mayor que 0.';
      } else {
        return [{ cantidad_minima, precio, i }];
      }
      return [];
    });

    const ordenados = [...escalones].sort((a, b) => a.cantidad_minima - b.cantidad_minima);
    ordenados.forEach((fila, indice) => {
      const anterior = ordenados[indice - 1];
      if (anterior && (fila.cantidad_minima === anterior.cantidad_minima || fila.precio >= anterior.precio)) {
        errores[fila.i] = 'Las cantidades deben subir y los precios bajar.';
      }
    });
    this.errores.set(errores);
    this.mensaje.set('');
    if (Object.keys(errores).length > 0) return;

    this.enviando.set(true);
    this.servicio.guardar(this.varianteId(), {
      escalones: escalones.map(({ cantidad_minima, precio }) => ({ cantidad_minima, precio })),
    }).pipe(finalize(() => this.enviando.set(false))).subscribe({
      next: escalonesGuardados => {
        this.cargarFilas(escalonesGuardados);
        this.mensaje.set('Escalones guardados.');
      },
      error: error => {
        const negocio = leerErrorNegocio(error);
        const indice = negocio?.contexto['indice'];
        if (negocio?.codigo === 'escalones_invalidos' && typeof indice === 'number' && this.filas()[indice]) {
          this.errores.set({ [indice]: negocio.mensaje });
        } else {
          this.mensaje.set(mensajeError(error, 'No se pudieron guardar los escalones.'));
        }
      },
    });
  }

  private cargarFilas(escalones: PrecioEscalon[]): void {
    this.filas.set(escalones.map(escalon => ({
      cantidad_minima: Number(escalon.cantidad_minima),
      precio: Number(escalon.precio),
    })));
  }
}
