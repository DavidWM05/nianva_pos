import {
  ChangeDetectionStrategy,
  Component,
  Input,
  Output,
  EventEmitter,
  signal,
} from '@angular/core';
import {
  CambioListado,
  ColumnaListado,
  MetaListado,
  TablaComponent,
} from '@nianva/ui-data';
import { PageComponent } from '@nianva/ui-layout';

import { MovimientoKardex } from '@nianva/domain-inventario';

const MOTIVOS: Record<MovimientoKardex['motivo'], string> = {
  saldo_inicial: 'Saldo inicial',
  venta: 'Venta',
  compra: 'Compra',
  devolucion: 'Devolución',
  merma: 'Merma',
  ajuste: 'Ajuste',
  apartado: 'Apartado',
  conteo: 'Conteo',
  traspaso: 'Traspaso',
};

type FilaKardex = MovimientoKardex & { motivoVisible: string };

/** D28: el movimiento manual muestra también el motivo del catálogo con que se registró. */
function motivoVisible(movimiento: MovimientoKardex): string {
  const motivo = MOTIVOS[movimiento.motivo];
  return movimiento.motivo_detalle ? `${motivo} · ${movimiento.motivo_detalle}` : motivo;
}

/**
 * Historial de movimientos de una variante -- solo lectura (kardex nunca
 * se escribe desde el frontend, solo desde InventarioService en el
 * backend). Tabla propia, no nucleo-data-table: es un listado acotado
 * (ultimos 100, sin paginacion -- ver KardexController) para dar
 * contexto dentro del registro, mismo criterio que el historial de
 * ventas de Cliente en Crm.
 */
@Component({
  selector: 'nucleo-kardex-list',
  standalone: true,
  imports: [PageComponent, TablaComponent],
  templateUrl: './kardex-list.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class KardexListComponent {
  @Input() movimientos: MovimientoKardex[] = [];
  @Input() cargando = false;
  @Input() error = false;
  @Output() reintentar = new EventEmitter<void>();
  private readonly pagina = signal(1);
  private readonly cantidadFilas = signal(100);
  protected get meta(): MetaListado {
    return {
      total: this.movimientos.length,
      page: this.pagina(),
      rows: this.cantidadFilas(),
      filtros_aplicados: {},
      permisos: {},
    };
  }
  protected get filas(): FilaKardex[] {
    return this.movimientos.slice(
      (this.pagina() - 1) * this.cantidadFilas(),
      this.pagina() * this.cantidadFilas(),
    ).map((movimiento) => ({ ...movimiento, motivoVisible: motivoVisible(movimiento) }));
  }
  protected cambiar(evento: CambioListado): void {
    this.pagina.set(evento.page);
    this.cantidadFilas.set(evento.rows);
  }
  protected readonly columnas: ColumnaListado<FilaKardex>[] = [
    { tipo: 'texto', campo: 'tipo', encabezado: 'Tipo' },
    { tipo: 'cantidad', campo: 'cantidad', encabezado: 'Cantidad' },
    { tipo: 'texto', campo: 'motivoVisible', encabezado: 'Motivo' },
    { tipo: 'texto', campo: 'lote_codigo', encabezado: 'Lote' },
    { tipo: 'texto', campo: 'sucursal_nombre', encabezado: 'Sucursal' },
    { tipo: 'texto', campo: 'usuario_nombre', encabezado: 'Usuario' },
    { tipo: 'fechaHora', campo: 'fecha', encabezado: 'Fecha' },
    {
      tipo: 'cantidad',
      campo: 'stock_despues',
      encabezado: 'Stock resultante',
    },
  ];
}
