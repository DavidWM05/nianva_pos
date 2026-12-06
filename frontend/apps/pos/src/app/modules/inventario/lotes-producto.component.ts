import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal } from '@angular/core';
import { LoteInventarioListadoService, type LoteInventario } from '@nianva/domain-inventario';
import { TablaComponent, type CambioListado, type ColumnaListado, type MetaListado } from '@nianva/ui-data';
import { PageComponent } from '@nianva/ui-layout';
import { mostrarCaducidad } from './mostrar-caducidad';

type Fila = LoteInventario & { nombreLote: string; caducidad: string };

@Component({
  selector: 'nucleo-lotes-producto',
  imports: [PageComponent, TablaComponent],
  template: `
    <ui-page [estado]="estado()" forma="listado" (reintentar)="recargar()">
      <ui-tabla [columnas]="columnas" [filas]="filas()" [meta]="meta()"
        [cargando]="estado() === 'cargando'" mensajeVacio="No hay lotes con existencia."
        (cambio)="cambiarPagina($event)" />
    </ui-page>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LotesProductoComponent {
  readonly productoId = input.required<number>();
  private readonly servicio = inject(LoteInventarioListadoService);
  private readonly consulta = signal({ page: 1, rows: 25 });
  protected readonly estado = signal<'listo' | 'cargando' | 'error'>('cargando');
  protected readonly meta = signal<MetaListado | null>(null);
  private readonly lotes = signal<LoteInventario[]>([]);
  protected readonly filas = computed<Fila[]>(() => this.lotes().map(lote => ({
    ...lote, nombreLote: lote.codigo ?? 'Sin lote',
    caducidad: mostrarCaducidad(lote),
  })));
  protected readonly columnas: ColumnaListado<Fila>[] = [
    { tipo: 'principal', campo: 'nombreLote', encabezado: 'Lote' },
    { tipo: 'texto', campo: 'sucursal_id', encabezado: 'Sucursal' },
    { tipo: 'texto', campo: 'caducidad', encabezado: 'Caducidad' },
    { tipo: 'estado', campo: 'estado_caducidad', encabezado: 'Estado', entidad: 'loteInventario' },
    { tipo: 'cantidad', campo: 'cantidad', encabezado: 'Existencia' },
  ];

  constructor() {
    effect(limpiar => {
      this.estado.set('cargando');
      const carga = this.servicio.listar({
        ...this.consulta(), sortField: null, sortOrder: null,
        filtros: { filtro_producto_id: String(this.productoId()) },
      }).subscribe({
        next: resultado => {
          this.lotes.set(resultado.data);
          this.meta.set(resultado.meta);
          this.estado.set('listo');
        },
        error: () => this.estado.set('error'),
      });
      limpiar(() => carga.unsubscribe());
    });
  }

  protected cambiarPagina(evento: CambioListado): void {
    const previa = this.consulta();
    if (previa.page !== evento.page || previa.rows !== evento.rows) {
      this.consulta.set({ page: evento.page, rows: evento.rows });
    }
  }

  protected recargar(): void {
    this.consulta.update(consulta => ({ ...consulta }));
  }
}
