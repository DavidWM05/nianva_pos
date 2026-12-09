import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { SesionActualService } from '@nianva/domain-sesion';
import { CajaService, GastoService } from '@nianva/domain-tpv';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { GastoRegistroComponent } from './gasto-registro.component';

function montar(id?: string, abierta = true, permisos = ['gastos.anular']) {
  const gasto = { id: 'g1', descripcion: 'Luz', categoria_nombre: 'Servicios', monto: '20.00', estado: 'activo', fecha: '2026-12-08T18:00:00Z' };
  const anular = vi.fn(() => of({ ...gasto, estado: 'anulado', motivo_anulacion: 'Duplicado' }));
  const registrar = vi.fn(() => of(gasto));
  TestBed.configureTestingModule({
    imports: [GastoRegistroComponent],
    providers: [
      provideRouter([]),
      { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id }) } } },
      { provide: REGISTRO_NAVEGACION, useValue: [{ clave: 'gastos', ruta: 'gastos', nombre: 'Gastos', icono: 'pi pi-receipt' }] },
      { provide: SesionActualService, useValue: { sesion: () => ({ permisos }) } },
      { provide: CajaService, useValue: { actual: () => of({ sesion: abierta ? { id: 'c1' } : null, permisos: { gastos_crear: true } }) } },
      { provide: GastoService, useValue: {
        obtener: () => of(gasto), registrar, anular,
        categoriasActivas: () => of([{ id: 8, nombre: 'Otros', es_sistema: true }, { id: 4, nombre: 'Servicios' }]),
      } },
    ],
  });
  const fixture = TestBed.createComponent(GastoRegistroComponent);
  fixture.detectChanges();
  return { fixture, anular, registrar, el: fixture.nativeElement as HTMLElement };
}

describe('GastoRegistroComponent', () => {
  it('exige caja abierta antes de mostrar el formulario', () => {
    const { el, registrar } = montar(undefined, false);
    expect(el.textContent).toContain('Abre la caja de esta terminal');
    expect(el.querySelector('select')).toBeNull();
    expect(registrar).not.toHaveBeenCalled();
  });

  it('preselecciona Otros como categoría obligatoria al abrir el alta', async () => {
    const { fixture, el } = montar();
    await fixture.whenStable();
    const categoria = el.querySelector('select');
    expect(categoria?.required).toBe(true);
    expect(categoria?.selectedOptions[0]?.textContent?.trim()).toBe('Otros');
    expect(fixture.componentInstance['categoria']()).toBe('otros');
  });

  it('anula el gasto activo con la llave de la operación y refresca el detalle', () => {
    const { fixture, el, anular } = montar('g1');
    expect(el.textContent).toContain('Servicios');
    fixture.componentInstance['motivo'].set('Duplicado');
    fixture.componentInstance['anular']();
    fixture.detectChanges();
    expect(anular).toHaveBeenCalledWith('g1', 'Duplicado', expect.any(String));
    expect(el.textContent).toContain('Anulado');
    expect(el.textContent).toContain('Duplicado');
  });

  it('oculta Anular si falta el permiso', () => {
    const { el } = montar('g1', true, ['gastos.crear']);
    expect(Array.from(el.querySelectorAll('button')).some((boton) => boton.textContent?.trim() === 'Anular')).toBe(false);
  });
});
