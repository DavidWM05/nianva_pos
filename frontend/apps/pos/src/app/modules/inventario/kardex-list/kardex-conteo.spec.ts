import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { proveedoresDePantalla } from '../../../testing/proveedores-pantalla';
import { KardexListComponent } from './kardex-list.component';

describe('Motivo de conteo en el kardex', () => {
  it('presenta una etiqueta legible para cada motivo del kardex', () => {
    TestBed.configureTestingModule({ imports: [KardexListComponent], providers: [...proveedoresDePantalla()] });
    const fixture = TestBed.createComponent(KardexListComponent);
    const motivos = ['saldo_inicial', 'venta', 'compra', 'devolucion', 'merma', 'ajuste', 'apartado', 'conteo'] as const;
    fixture.componentInstance.movimientos = motivos.map((motivo, indice) => ({
      id: indice + 1, tipo: 'entrada', cantidad: '2.000', motivo, sucursal_nombre: 'Centro',
      usuario_nombre: 'Ana', stock_despues: '12.000', fecha: '2026-12-07T10:00:00Z',
    }));
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    const etiquetas = Array.from(elemento.querySelectorAll('td.mat-column-motivoVisible'), (celda) => celda.textContent?.trim());
    expect(etiquetas).toEqual(['Saldo inicial', 'Venta', 'Compra', 'Devolución', 'Merma', 'Ajuste', 'Apartado', 'Conteo']);
  });

  it('muestra Conteo para el movimiento de inventario físico', () => {
    TestBed.configureTestingModule({ imports: [KardexListComponent], providers: [...proveedoresDePantalla()] });
    const fixture = TestBed.createComponent(KardexListComponent);
    fixture.componentInstance.movimientos = [{
      id: 1, tipo: 'entrada', cantidad: '2.000', motivo: 'conteo', sucursal_nombre: 'Centro',
      usuario_nombre: 'Ana', stock_despues: '12.000', fecha: '2026-12-07T10:00:00Z',
    }];
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Conteo');
  });
});
