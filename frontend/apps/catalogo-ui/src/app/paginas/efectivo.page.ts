import { ChangeDetectionStrategy, Component } from '@angular/core';
import { PageHeaderComponent, SectionComponent } from '@nianva/ui-layout';
import { ImpresoComponent, impresoDeEfectivo } from '@nianva/ui-print';

@Component({
  selector: 'cat-efectivo-page',
  imports: [ImpresoComponent, PageHeaderComponent, SectionComponent],
  template: ' <ui-page-header clave="catalogo-efectivo" /> <ui-section titulo="Ticket 80 mm"><ui-impreso [impreso]="impreso" formato="ticket-80" /></ui-section> ',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EfectivoPage {
  protected readonly impreso = impresoDeEfectivo({
    tipo: 'retiro', monto: '100.00', motivo: 'Resguardo de efectivo', estado: 'activo',
    encabezado: {
      empresa: 'Abarrotes La Esquina', rfc: null, telefono: null, sucursal: 'Sucursal Centro',
      folio: 'EF-1-7', fecha: '2026-12-08T10:00:00-06:00', usuario: 'Elena García',
    },
  });
}
