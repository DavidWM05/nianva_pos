import { Injectable, computed, inject } from '@angular/core';
import { SesionActualService } from '@nianva/domain-sesion';

export type AnchoTicket = 'ticket-58' | 'ticket-80';

/**
 * D26: el ancho del ticket es el papel de la impresora de esta terminal (`formato_impresion` de la
 * configuración del TPV que trae la sesión), no una preferencia del navegador. Una terminal en
 * carta o sin dato imprime sus tickets a 80 mm, como antes.
 */
@Injectable({ providedIn: 'root' })
export class AnchoTicketTerminalService {
  private readonly sesion = inject(SesionActualService);

  readonly ancho = computed<AnchoTicket>(() => (this.sesion.sesion()?.tpv?.formato_impresion === '58mm' ? 'ticket-58' : 'ticket-80'));
}
