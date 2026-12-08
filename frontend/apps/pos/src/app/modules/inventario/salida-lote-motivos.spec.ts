import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { LoteInventarioListadoService, type MotivoAjuste } from '@nianva/domain-inventario';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { KardexListComponent } from './kardex-list/kardex-list.component';
import { SalidaLoteComponent } from './salida-lote.component';

const lote = {
  id: '01J00000000000000000000000', codigo: 'EX-12', fecha_caducidad: '2025-11-30',
  caducidad_precision: 'mes', cantidad: '3.000', estado_caducidad: 'caducado',
  sucursal_id: 1, variante_id: 4, producto_id: 2, producto_nombre: 'Producto',
};
const meta = { total: 1, page: 1, rows: 25, filtros_aplicados: {}, permisos: {} };
const motivos: MotivoAjuste[] = [
  { id: 7, nombre: 'Caducado', tipo: 'merma', activo: true },
  { id: 8, nombre: 'Corrección', tipo: 'ajuste', activo: true },
];

/** D28: la salida de lote elige un motivo del catálogo y el kardex lo muestra. */
describe('motivo de ajuste en la salida de lote', () => {
  function crear(conMotivos: MotivoAjuste[]) {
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
    fixture.componentRef.setInput('motivos', conMotivos);
    fixture.detectChanges();
    // ui-modal pinta su contenido en una capa fuera del fixture.
    return { fixture, registrarSalida, el: document.body };
  }

  it('ofrece los motivos del catálogo con su tipo', () => {
    const { el } = crear(motivos);

    const opciones = Array.from(el.querySelectorAll('select[name="motivo_ajuste_id"] option')).map((o) => o.textContent?.trim());
    expect(opciones).toEqual(['Elige un motivo', 'Caducado · Merma', 'Corrección · Ajuste']);
    expect(el.querySelector('select[name="motivo"]')).toBeNull();
  });

  it('exige elegir un motivo antes de registrar', () => {
    const { fixture, registrarSalida, el } = crear(motivos);
    const formulario = fixture.componentInstance;
    formulario['seleccionado'].set(lote.id);
    formulario['cantidad'].set(1);

    formulario['guardar']();
    fixture.detectChanges();

    expect(registrarSalida).not.toHaveBeenCalled();
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Elige el motivo de la salida.');
  });

  it('manda el id del motivo elegido, sin el motivo suelto', () => {
    const { fixture, registrarSalida } = crear(motivos);
    const formulario = fixture.componentInstance;
    formulario['seleccionado'].set(lote.id);
    formulario['cantidad'].set(2);
    formulario['motivoAjusteId'].set(7);

    formulario['guardar']();

    expect(registrarSalida).toHaveBeenCalledWith({
      variante_id: 4, sucursal_id: 1, lote_id: lote.id, tipo: 'salida', cantidad: 2, motivo_ajuste_id: 7,
    }, expect.any(String));
  });

  it('el kardex muestra el motivo del catálogo junto al motivo', () => {
    const fixture = TestBed.createComponent(KardexListComponent);
    fixture.componentRef.setInput('movimientos', [
      { id: 1, tipo: 'salida', cantidad: '2.000', motivo: 'merma', motivo_detalle: 'Caducado', sucursal_nombre: 'Centro', usuario_nombre: 'Ana', stock_despues: '1.000', fecha: '2026-12-08T10:00:00Z' },
      { id: 2, tipo: 'salida', cantidad: '1.000', motivo: 'venta', motivo_detalle: null, sucursal_nombre: 'Centro', usuario_nombre: 'Ana', stock_despues: '3.000', fecha: '2026-12-08T09:00:00Z' },
    ]);
    fixture.detectChanges();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Merma · Caducado');
    expect(texto).not.toContain('Venta ·');
  });
});
