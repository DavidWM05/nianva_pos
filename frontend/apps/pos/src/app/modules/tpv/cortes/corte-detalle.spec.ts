import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { SesionActualService } from '@nianva/domain-sesion';
import { CorteCajaListadoService, type CorteCaja } from '@nianva/domain-tpv';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { CorteDetalleComponent } from './corte-detalle.component';

function montar(esperado: boolean) {
  const corte = {
    id: 'c1', folio: 'CC-1', estado: 'cerrada', monto_cierre: '45.00',
    ...(esperado ? { total_teorico: '40.00', diferencia: '5.00' } : {}),
    metodos: [{ metodo_pago_id: 2, nombre: 'Tarjeta', tipo: 'tarjeta', monto_contado: '45.00', monto_conciliado: null }],
  } as CorteCaja;
  const conciliar = vi.fn(() => of(corte.metodos![0]));
  TestBed.configureTestingModule({ providers: [
    provideRouter([]),
    { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'c1' }) } } },
    { provide: SesionActualService, useValue: { sesion: () => ({ permisos: ['caja.conciliar'] }) } },
    { provide: CorteCajaListadoService, useValue: { obtener: () => of(corte), conciliar } },
    { provide: REGISTRO_NAVEGACION, useValue: [{ clave: 'tpv-cortes', ruta: 'tpv/cortes', nombre: 'Cortes de caja' }] },
  ] });
  const fixture = TestBed.createComponent(CorteDetalleComponent);
  fixture.detectChanges();
  return { fixture, conciliar, el: fixture.nativeElement as HTMLElement };
}

describe('CorteDetalleComponent', () => {
  it.each([false, true])('solo muestra el esperado publicado por el servidor (%s)', (esperado) => {
    const { el } = montar(esperado);
    expect(el.textContent?.includes('Total esperado')).toBe(esperado);
    expect(el.textContent).toContain('45.00');
  });

  it('concilia el método seleccionado conservando el contado original', () => {
    const { fixture, conciliar } = montar(true);
    const componente = fixture.componentInstance;
    componente['abrirConciliacion'](componente['corte']()!.metodos![0]);
    componente['monto'].set(42);
    componente['guardar']();
    expect(conciliar).toHaveBeenCalledWith('c1', { metodo_pago_id: 2, monto: 42, nota: null }, expect.any(String));
  });
});
