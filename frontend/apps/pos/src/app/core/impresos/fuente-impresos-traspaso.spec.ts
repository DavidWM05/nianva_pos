import { TestBed } from '@angular/core/testing';
import { TraspasoService } from '@nianva/domain-inventario';
import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { FuenteImpresos } from './fuente-impresos';

// C4 (UI-12): la remisión del traspaso pide GET /inventario/traspasos/{traspaso}/impreso.

describe('FuenteImpresos: remisión de traspaso', () => {
  it('pide la foto del traspaso y la traduce a la remisión', async () => {
    const impreso = vi.fn(() => of({
      encabezado: { empresa: 'Tienda', rfc: null, telefono: null, logo_url: null, sucursal: 'Centro', folio: 'TR-1-1', fecha: null, usuario: null },
      pie: { mensaje_ticket: null },
      traspaso: {
        id: 't1', folio: 'TR-1-1', estado: 'en_transito', sucursal_origen_id: 1, sucursal_destino_id: 2,
        sucursal_origen_nombre: 'Centro', sucursal_destino_nombre: 'Norte', enviado_en: null, recibido_en: null, cancelado_en: null,
        enviado_por_nombre: null, recibido_por_nombre: null, cancelado_por_nombre: null, valor_faltante: null, lineas: [],
      },
    }));
    TestBed.configureTestingModule({ providers: [{ provide: TraspasoService, useValue: { impreso } }] });

    const remision = await firstValueFrom(TestBed.inject(FuenteImpresos).obtener({ tipo: 'traspaso', traspaso: 't1' }));

    expect(impreso).toHaveBeenCalledWith('t1');
    expect(remision.titulo).toBe('Remisión de traspaso');
  });
});
