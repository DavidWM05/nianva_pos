import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CajaActual, CajaService } from '@nianva/domain-tpv';
import { InicioResumen, InicioService } from '@nianva/domain-nucleo';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ulidDePrueba } from '../../../../testing/ulid-de-prueba';
import { InicioComponent } from './inicio.component';

const resumen: InicioResumen = { ventas_hoy: { cantidad: 0, total: '0.00' }, apartados_por_vencer: [] };
const permisos = { abrir: false, cerrar: true, gastos_ver: true, gastos_crear: true };

function cajaCon(fecha: string | null): CajaActual {
  return {
    sesion: fecha === null ? null : {
      id: ulidDePrueba(1), sucursal_id: 1, usuario_id: 1, monto_apertura: '0', monto_cierre: null,
      fecha_apertura: fecha, fecha_cierre: null, estado: 'abierta',
    },
    resumen: fecha === null ? null : { ventas_count: 5, total_ventas: '800.00', total_gastos: '0.00' },
    permisos,
  };
}

async function crear(caja: CajaActual): Promise<ComponentFixture<InicioComponent>> {
  await TestBed.configureTestingModule({
    imports: [InicioComponent],
    providers: [
      ...proveedoresDePantalla(), provideRouter([]),
      { provide: InicioService, useValue: { resumen: vi.fn().mockReturnValue(of(resumen)) } },
      { provide: CajaService, useValue: { actual: vi.fn().mockReturnValue(of(caja)) } },
    ],
  }).compileComponents();
  const fixture = TestBed.createComponent(InicioComponent);
  fixture.detectChanges();
  return fixture;
}

afterEach(() => vi.useRealTimers());

describe('InicioComponent duracion de caja (DR8)', () => {
  it('menos de 24 h muestra Abierta hace 5 h 32 min', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-07-23T13:32:00Z'));
    const fixture = await crear(cajaCon('2026-07-23T08:00:00Z'));
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('5 h 32 min');
  });

  it('de 24 a 48 h muestra el aviso de 24 horas', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-07-24T09:00:00Z'));
    const fixture = await crear(cajaCon('2026-07-23T08:00:00Z'));
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Esta caja lleva más de 24 horas abierta');
  });

  it('desde 48 h dice más de 2 días', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-07-25T09:00:00Z'));
    const fixture = await crear(cajaCon('2026-07-23T08:00:00Z'));
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('más de 2 días');
  });

  it('fecha inválida muestra Duración no disponible', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-07-23T13:32:00Z'));
    const fixture = await crear(cajaCon('no-es-fecha'));
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Duración no disponible');
  });

  it('fecha futura nunca es negativa', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-07-23T13:32:00Z'));
    const fixture = await crear(cajaCon('2026-07-23T15:00:00Z'));
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('-');
  });

  it('limpia el temporizador al destruir', async () => {
    vi.useFakeTimers();
    const fixture = await crear(cajaCon('2026-07-23T08:00:00Z'));
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    fixture.destroy();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('con caja cerrada no hay duración', async () => {
    vi.useFakeTimers(); vi.setSystemTime(new Date('2026-07-23T13:32:00Z'));
    const fixture = await crear(cajaCon(null));
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Abierta hace');
  });
});
