import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';

import { FiltroOrdenComponent } from './filtro-orden.component';
import { OpcionOrden } from './filtros.types';

const opciones: OpcionOrden[] = [
  { label: 'Más recientes', campo: 'created_at', direccion: 'desc' },
  { label: 'Más antiguos', campo: 'created_at', direccion: 'asc' },
  { label: 'Nombre A–Z', campo: 'nombre', direccion: 'asc' },
];

describe('FiltroOrdenComponent', () => {
  it('emite campo y direccion al elegir una opcion', async () => {
    await TestBed.configureTestingModule({ imports: [FiltroOrdenComponent] }).compileComponents();
    const fixture = TestBed.createComponent(FiltroOrdenComponent);
    fixture.componentRef.setInput('opciones', opciones);
    fixture.detectChanges();
    const emitir = vi.fn();
    fixture.componentInstance.cambio.subscribe(emitir);

    fixture.componentInstance.onCambio('created_at:desc');

    expect(emitir).toHaveBeenCalledWith({ campo: 'created_at', direccion: 'desc' });
  });

  it('muestra las opciones y el valor inicial', async () => {
    await TestBed.configureTestingModule({ imports: [FiltroOrdenComponent] }).compileComponents();
    const fixture = TestBed.createComponent(FiltroOrdenComponent);
    fixture.componentRef.setInput('opciones', opciones);
    fixture.componentRef.setInput('valor', 'nombre:asc');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('ui-select-filtro')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Ordenar por');
  });
});
