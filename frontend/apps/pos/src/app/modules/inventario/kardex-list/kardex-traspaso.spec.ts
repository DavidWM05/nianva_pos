import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { proveedoresDePantalla } from '../../../testing/proveedores-pantalla';
import { KardexListComponent } from './kardex-list.component';

// C4: la salida del origen y la entrada del destino de un traspaso se leen «Traspaso» en el kardex.

describe('Motivo de traspaso en el kardex', () => {
  it('muestra Traspaso en la salida y en la entrada', () => {
    TestBed.configureTestingModule({ imports: [KardexListComponent], providers: [...proveedoresDePantalla()] });
    const fixture = TestBed.createComponent(KardexListComponent);
    fixture.componentInstance.movimientos = (['salida', 'entrada'] as const).map((tipo, indice) => ({
      id: indice + 1, tipo, cantidad: '3.000', motivo: 'traspaso', sucursal_nombre: indice ? 'Norte' : 'Centro',
      usuario_nombre: 'Ana', stock_despues: '9.000', fecha: '2026-12-07T10:00:00Z',
    }));
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    const etiquetas = Array.from(elemento.querySelectorAll('td.mat-column-motivoVisible'), (celda) => celda.textContent?.trim());
    expect(etiquetas).toEqual(['Traspaso', 'Traspaso']);
  });
});
