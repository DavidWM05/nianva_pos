import { InjectionToken } from '@angular/core';
import type { Observable } from 'rxjs';

export interface ConsultaSaldoGiftCard {
  consultarSaldo(codigo: string): Observable<{ saldo: string; utilizable: boolean }>;
}

export const CONSULTA_SALDO_GIFT_CARD = new InjectionToken<ConsultaSaldoGiftCard | null>('CONSULTA_SALDO_GIFT_CARD');
