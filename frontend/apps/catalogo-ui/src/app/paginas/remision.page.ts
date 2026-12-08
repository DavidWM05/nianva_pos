import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageHeaderComponent, SectionComponent } from '@nianva/ui-layout';
import { FormatoImpreso, Impreso, ImpresoComponent } from '@nianva/ui-print';

/**
 * C4 (UI-12 y UI-14): un impreso con datos del documento y firmas, como la remisión de un
 * traspaso: origen, destino y estado bajo el encabezado, lo enviado con sus lotes, y las líneas
 * para la firma de quien envía y quien recibe. Sin pagos ni pie.
 */
const REMISION_DE_EJEMPLO: Impreso = {
  titulo: 'Remisión de traspaso',
  encabezado: {
    empresa: 'Abarrotes La Esquina',
    rfc: 'AES010101AAA',
    telefono: '555 123 4567',
    sucursal: 'Sucursal Centro',
    folio: 'TR-1-7',
    fecha: '2026-12-07T10:00:00-06:00',
    usuario: 'Elena Envía',
  },
  datos: [
    { etiqueta: 'Origen', valor: 'Sucursal Centro' },
    { etiqueta: 'Destino', valor: 'Sucursal Norte' },
    { etiqueta: 'Estado', valor: 'Recibido' },
  ],
  tabla: {
    columnas: [
      { titulo: 'Producto', numerica: false },
      { titulo: 'Enviado', numerica: true },
      { titulo: 'Recibido', numerica: true },
      { titulo: 'Faltante', numerica: true },
    ],
    filas: [
      [{ texto: 'Queso fresco (1 kg)' }, { cantidad: '3.000', unidad: '' }, { cantidad: '2.000', unidad: '' }, { cantidad: '1.000', unidad: '' }],
      [{ texto: 'Lote L-A · caduca 15/01/2027' }, { cantidad: '3.000', unidad: '' }, { texto: '' }, { texto: '' }],
      [{ texto: 'Agua 1L' }, { cantidad: '12.000', unidad: '' }, { cantidad: '12.000', unidad: '' }, { cantidad: '0.000', unidad: '' }],
    ],
  },
  totales: [{ etiqueta: 'Valor del faltante', importe: '4.50', destacado: true }],
  pagos: [],
  firmas: [
    { etiqueta: 'Envía', nombre: 'Elena Envía' },
    { etiqueta: 'Recibe', nombre: 'Raúl Recibe' },
  ],
  pie: null,
};

@Component({
  selector: 'cat-remision-page',
  standalone: true,
  imports: [ImpresoComponent, PageHeaderComponent, SectionComponent],
  template: `
    <ui-page-header clave="catalogo-remision" subtitulo="Datos del documento y firmas, en ticket de 80 mm y carta" />

    @for (formato of formatos; track formato.valor) {
      <ui-section [titulo]="formato.titulo">
        <ui-impreso [impreso]="impreso" [formato]="formato.valor" />
      </ui-section>
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RemisionPage {
  protected readonly impreso = REMISION_DE_EJEMPLO;
  protected readonly formatos: { valor: FormatoImpreso; titulo: string }[] = [
    { valor: 'ticket-80', titulo: 'Ticket 80 mm' },
    { valor: 'carta', titulo: 'Carta' },
  ];
}
