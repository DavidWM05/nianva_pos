import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { LoteInventarioListadoService } from '@nianva/domain-inventario';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { KardexListComponent } from './kardex-list/kardex-list.component';
import { LotesProductoComponent } from './lotes-producto.component';
import { SalidaLoteComponent } from './salida-lote.component';

const lote = {
  id: '01J00000000000000000000000', codigo: 'EX-12', fecha_caducidad: '2025-11-30',
  caducidad_precision: 'mes', cantidad: '3.000', estado_caducidad: 'caducado',
  sucursal_id: 1, variante_id: 4, producto_id: 2, producto_nombre: 'Producto',
};
const meta = { total: 1, page: 1, rows: 25, filtros_aplicados: {}, permisos: {} };

describe('lotes en la ficha y kardex', () => {
  it('consulta la ficha por producto y muestra caducidad por mes', () => {
    const listar = vi.fn(() => of({ data: [lote], meta }));
    TestBed.configureTestingModule({
      imports: [LotesProductoComponent],
      providers: [{ provide: LoteInventarioListadoService, useValue: { listar } }],
    });
    const fixture = TestBed.createComponent(LotesProductoComponent);
    fixture.componentRef.setInput('productoId', 2);
    fixture.detectChanges();
    expect(listar).toHaveBeenCalledWith(expect.objectContaining({ filtros: { filtro_producto_id: '2' } }));
    expect(fixture.nativeElement.textContent).toContain('11/2025');
  });

  it('nombra el lote original en el kardex', () => {
    const fixture = TestBed.createComponent(KardexListComponent);
    fixture.componentRef.setInput('movimientos', [{ id: 1, lote_codigo: 'EX-12', tipo: 'entrada', cantidad: '3.000' }]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('EX-12');
  });

  it('marca un lote caducado y conserva su ULID al registrar la merma', () => {
    const registrarSalida = vi.fn(() => of({}));
    TestBed.configureTestingModule({
      imports: [SalidaLoteComponent],
      providers: [
        provideAnimationsAsync(),
        { provide: LoteInventarioListadoService, useValue: { listar: () => of({ data: [lote], meta }), registrarSalida } },
      ],
    });
    const fixture = TestBed.createComponent(SalidaLoteComponent);
    fixture.componentRef.setInput('varianteId', 4);
    fixture.detectChanges();
    const formulario = fixture.componentInstance;
    expect(formulario['opciones']()[0].label).toContain('11/2025 · Caducado · 3');
    formulario['seleccionado'].set(lote.id);
    formulario['cantidad'].set(2);
    formulario['guardar']();
    expect(registrarSalida).toHaveBeenCalledWith({
      variante_id: 4, cantidad: 2, lote_id: lote.id, sucursal_id: 1, tipo: 'salida', motivo: 'merma',
    }, expect.any(String));
  });
});
