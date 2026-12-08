import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { SesionActualService } from '@nianva/domain-sesion';
import { MovimientoEfectivoService } from '@nianva/domain-tpv';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { AutorizacionSupervisorService } from '../../../core/supervisor/autorizacion-supervisor.service';
import { MovimientosEfectivoComponent } from './movimientos-efectivo.component';

describe('MovimientosEfectivoComponent', () => {
  function montar(permisos: string[] = []) {
    const movimiento = { id: 'm1', folio: 'EF-1', tipo: 'retiro', estado: 'activo', monto: '100.00', motivo: 'Bóveda' };
    const servicio = { listar: vi.fn(() => of([movimiento])), registrar: vi.fn(), anular: vi.fn(() => of(movimiento)) };
    TestBed.configureTestingModule({ providers: [
      { provide: MovimientoEfectivoService, useValue: servicio },
      { provide: SesionActualService, useValue: { sesion: () => ({ permisos }) } },
    ] });
    const fixture = TestBed.createComponent(MovimientosEfectivoComponent);
    fixture.componentRef.setInput('caja', 'caja-1');
    fixture.detectChanges();
    return { fixture, servicio };
  }

  it('lista el folio de la caja y reserva Anular para el permiso correspondiente', () => {
    const { fixture, servicio } = montar();
    expect(servicio.listar).toHaveBeenCalledWith('caja-1');
    expect(fixture.nativeElement.textContent).toContain('EF-1');
    expect(fixture.nativeElement.textContent).not.toContain('Anular');
  });

  it('reintenta el retiro con la misma llave y el token solicitado por el servidor', () => {
    const { fixture, servicio } = montar();
    servicio.registrar.mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 403, error: { error_code: 'supervisor_requerido', message: 'Supervisor' } })))
      .mockReturnValue(of({ id: 'm1' }));
    fixture.componentInstance.abrir('retiro');
    fixture.componentInstance.monto.set(100);
    fixture.componentInstance.motivo.set('Bóveda');
    fixture.componentInstance.guardar();
    const pendiente = TestBed.inject(AutorizacionSupervisorService).pendiente();
    expect(pendiente?.solicitud.accion).toBe('caja.movimiento_efectivo');
    pendiente?.resolver('token');
    expect(servicio.registrar.mock.calls[1]).toEqual([{ tipo: 'retiro', monto: 100, motivo: 'Bóveda' }, servicio.registrar.mock.calls[0][1], 'token']);
  });
});
