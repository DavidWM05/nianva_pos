import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';

import { FiltroRangoComponent } from './filtro-rango.component';

describe('FiltroRangoComponent', () => {
  async function crear(tipo: 'dinero' | 'fecha') {
    await TestBed.configureTestingModule({ imports: [FiltroRangoComponent] }).compileComponents();
    const fixture = TestBed.createComponent(FiltroRangoComponent);
    fixture.componentRef.setInput('tipo', tipo);
    fixture.componentRef.setInput('etiqueta', tipo === 'dinero' ? 'Precio de venta' : 'Fecha de alta');
    fixture.detectChanges();

    return fixture;
  }

  it('emite el rango de dinero completo al cambiar un extremo', async () => {
    const fixture = await crear('dinero');
    const emitir = vi.fn();
    fixture.componentInstance.cambio.subscribe(emitir);

    fixture.componentInstance.cambiarDesde(10.5);
    expect(emitir).toHaveBeenLastCalledWith({ desde: 10.5, hasta: null });

    fixture.componentInstance.cambiarHasta(99);
    expect(emitir).toHaveBeenLastCalledWith({ desde: 10.5, hasta: 99 });
  });

  it('en fecha usa entradas de tipo date y emite el rango', async () => {
    const fixture = await crear('fecha');
    const emitir = vi.fn();
    fixture.componentInstance.cambio.subscribe(emitir);
    const entradas = fixture.nativeElement.querySelectorAll('input[type="date"]');

    expect(entradas).toHaveLength(2);
    fixture.componentInstance.cambiarDesde('2026-01-01');
    fixture.componentInstance.cambiarHasta('2026-01-31');

    expect(emitir).toHaveBeenLastCalledWith({ desde: '2026-01-01', hasta: '2026-01-31' });
  });
});
