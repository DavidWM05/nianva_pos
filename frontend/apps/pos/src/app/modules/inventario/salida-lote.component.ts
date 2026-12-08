import { ChangeDetectionStrategy, Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LoteInventarioListadoService, type LoteInventario, type MotivoAjuste } from '@nianva/domain-inventario';
import { FiltroBusquedaComponent } from '@nianva/ui-data';
import { BtnEnviarComponent, CampoComponent, SelectFiltroComponent } from '@nianva/ui-forms';
import { ModalComponent } from '@nianva/ui-overlays';
import { CantidadPipe } from '@nianva/ui-format';
import { mensajeError } from '@nianva/ui-shared';
import { finalize } from 'rxjs';
import { IntentoOperacion } from '../../core/operaciones/intento-operacion';
import { estadoCaducidad, mostrarCaducidad } from './mostrar-caducidad';

@Component({
  selector: 'nucleo-salida-lote',
  imports: [FormsModule, FiltroBusquedaComponent, BtnEnviarComponent, CampoComponent, SelectFiltroComponent, ModalComponent],
  providers: [CantidadPipe],
  templateUrl: './salida-lote.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SalidaLoteComponent {
  private readonly servicio = inject(LoteInventarioListadoService);
  private readonly cantidadPipe = inject(CantidadPipe);
  private readonly intento = new IntentoOperacion();
  readonly varianteId = input.required<number>();
  /**
   * D28: los motivos activos del catálogo. Con al menos uno, la salida exige elegirlo y manda
   * su id; sin catálogo queda la elección de siempre entre merma y ajuste.
   */
  readonly motivos = input<MotivoAjuste[]>([]);
  readonly cerrado = output<void>();
  readonly registrado = output<void>();
  protected readonly lotes = signal<LoteInventario[]>([]);
  protected readonly buscando = signal('');
  protected readonly seleccionado = signal<string | null>(null);
  protected readonly cantidad = signal<number | null>(null);
  protected readonly enviando = signal(false);
  protected readonly error = signal('');
  protected readonly motivo = signal<'merma' | 'ajuste'>('merma');
  protected readonly motivoAjusteId = signal<number | null>(null);
  protected readonly opcionesMotivo = computed(() => this.motivos().map(motivo => ({
    label: `${motivo.nombre} · ${motivo.tipo === 'merma' ? 'Merma' : 'Ajuste'}`,
    value: motivo.id,
  })));
  protected readonly opciones = computed(() => this.lotes().map(lote => ({
    label: `${lote.codigo ?? 'Sin lote'} · ${mostrarCaducidad(lote)} · ${estadoCaducidad(lote.estado_caducidad)} · ${this.cantidadPipe.transform(lote.cantidad)} · Sucursal ${lote.sucursal_id}`,
    value: lote.id,
  })));

  constructor() {
    effect(limpiar => {
      const consulta = this.servicio.listar({
        page: 1, rows: 100, sortField: null, sortOrder: null,
        filtros: { filtro_variante_id: String(this.varianteId()), q: this.buscando() },
      }).subscribe({
        next: r => this.lotes.set(r.data),
        error: () => this.error.set('No se pudieron cargar los lotes.'),
      });
      limpiar(() => consulta.unsubscribe());
    });
  }

  protected guardar(): void {
    const cantidad = this.cantidad();
    const lote = this.lotes().find(fila => fila.id === this.seleccionado());
    if (!lote || cantidad === null || cantidad <= 0 || this.enviando()) return;
    const motivoAjusteId = this.motivoAjusteId();
    const conCatalogo = this.motivos().length > 0;
    if (conCatalogo && motivoAjusteId === null) {
      this.error.set('Elige el motivo de la salida.');
      return;
    }

    this.enviando.set(true);
    this.error.set('');
    const comun = { variante_id: this.varianteId(), sucursal_id: lote.sucursal_id, lote_id: lote.id, tipo: 'salida' as const, cantidad };
    const cuerpo = conCatalogo && motivoAjusteId !== null
      ? { ...comun, motivo_ajuste_id: motivoAjusteId }
      : { ...comun, motivo: this.motivo() };
    this.intento.ejecutar(cuerpo, llave => this.servicio.registrarSalida(cuerpo, llave))
      .pipe(finalize(() => this.enviando.set(false)))
      .subscribe({
        next: () => this.registrado.emit(),
        error: error => this.error.set(mensajeError(error, 'No se pudo registrar la salida.')),
      });
  }
}
