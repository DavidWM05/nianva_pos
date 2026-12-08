import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { SesionActualService } from '@nianva/domain-sesion';
import { VentaService } from '@nianva/domain-tpv';
import { CampoComponent } from '@nianva/ui-forms';
import { CantidadPipe } from '@nianva/ui-format';
import { mensajeError } from '@nianva/ui-shared';

interface ResultadoPrueba {
  nombre: string;
  /** Cantidad de la etiqueta; null = el código existe tal cual (cantidad 1). */
  cantidad: string | null;
}

/**
 * D5 (D20): prueba en vivo de una etiqueta de báscula. Usa el mismo escaneo que el TPV
 * (GET /ventas/codigo), así que prueba lo guardado y no lo que todavía no se guarda, y requiere
 * `ventas.crear`.
 */
@Component({
  selector: 'nucleo-prueba-etiqueta-bascula',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CampoComponent, CantidadPipe, MatButton],
  templateUrl: './prueba-etiqueta-bascula.component.html',
})
export class PruebaEtiquetaBasculaComponent {
  private readonly ventas = inject(VentaService);
  protected readonly puedeProbar = inject(SesionActualService).visible('ventas.crear');
  protected readonly codigo = signal('');
  protected readonly resultado = signal<ResultadoPrueba | null>(null);
  protected readonly error = signal<string | null>(null);
  protected readonly probando = signal(false);

  protected probar(): void {
    const codigo = this.codigo().trim();
    if (codigo === '' || this.probando()) return;
    this.probando.set(true);
    this.resultado.set(null);
    this.error.set(null);
    this.ventas.resolverCodigo(codigo).subscribe({
      next: (dato) => {
        this.resultado.set({ nombre: dato.producto_nombre, cantidad: dato.cantidad ?? null });
        this.probando.set(false);
      },
      error: (error) => {
        this.error.set(mensajeError(error, 'No se encontró el código.'));
        this.probando.set(false);
      },
    });
  }
}
