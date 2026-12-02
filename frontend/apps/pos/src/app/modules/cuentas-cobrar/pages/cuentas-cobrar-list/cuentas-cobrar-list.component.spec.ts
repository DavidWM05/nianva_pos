import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { CuentaCobrar, CuentaCobrarService, CuentasCobrarPagina } from '@nianva/domain-cuentas-cobrar';
import { CuentasCobrarListComponent } from './cuentas-cobrar-list.component';
import { ulidDePrueba } from '../../../../testing/ulid-de-prueba';

describe('CuentasCobrarListComponent', () => {
  let fixture: ComponentFixture<CuentasCobrarListComponent>;
  let cuentaCobrarService: { listar: ReturnType<typeof vi.fn> };

  const cuentas: CuentaCobrar[] = [
    {
      id: ulidDePrueba(1),
      folio: 'V-1-1',
      venta_id: ulidDePrueba(42),
      cliente: { id: ulidDePrueba(9), nombre: 'Juan Pérez' },
      monto_total: '500.00',
      saldo_pendiente: '500.00',
      fecha_vencimiento: '2026-08-01',
      estado: 'pendiente',
      dias_vencida: 0,
      created_at: '2026-07-27T10:00:00Z',
    },
  ];

  function paginaCon(data: CuentaCobrar[] = cuentas): CuentasCobrarPagina {
    return { data, total: data.length };
  }

  async function crearComponente(): Promise<void> {
    cuentaCobrarService = { listar: vi.fn().mockReturnValue(of(paginaCon())) };

    await TestBed.configureTestingModule({
      imports: [CuentasCobrarListComponent],
      providers: [
        provideAnimationsAsync(),
        ...proveedoresDePantalla(),
        provideRouter([]),
        { provide: CuentaCobrarService, useValue: cuentaCobrarService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CuentasCobrarListComponent);
    fixture.detectChanges();
  }

  it('carga las cuentas por cobrar al iniciar', async () => {
    await crearComponente();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Juan Pérez');
    expect(cuentaCobrarService.listar).toHaveBeenCalledTimes(1);
  });

  it('cambiar el filtro de estado vuelve a pedir la lista con filtro_estado', async () => {
    await crearComponente();

    fixture.componentInstance.onEstadoCambio('pendiente');

    expect(cuentaCobrarService.listar).toHaveBeenCalledTimes(2);
    expect(cuentaCobrarService.listar).toHaveBeenLastCalledWith(
      expect.objectContaining({ first: 0, filtros: { filtro_estado: 'pendiente' } }),
      '',
    );
  });

  it('activar "solo vencidas" vuelve a pedir la lista con vencidas=true', async () => {
    await crearComponente();

    fixture.componentInstance.onVencidasCambio(true);

    expect(cuentaCobrarService.listar).toHaveBeenCalledTimes(2);
    expect(cuentaCobrarService.listar).toHaveBeenLastCalledWith(
      expect.objectContaining({ first: 0, filtros: { filtro_estado: 'pendiente', vencidas: true } }),
      '',
    );
  });

  it('envia rango de vencimiento y saldo minimo al servicio', async () => {
    await crearComponente();

    fixture.componentInstance.onFechaCambio({ desde: '2026-01-01', hasta: '2026-01-31' });
    fixture.componentInstance.onSaldoMinimoCambio(100);

    const [evento] = cuentaCobrarService.listar.mock.calls.at(-1) as [Record<string, unknown>, string];
    expect(evento['filtros']).toEqual({
      filtro_estado: 'pendiente',
      filtro_fecha_vencimiento_desde: '2026-01-01',
      filtro_fecha_vencimiento_hasta: '2026-01-31',
      filtro_saldo_pendiente_min: 100,
    });
  });

  it('envia la busqueda como q al servicio', async () => {
    vi.useFakeTimers();
    await crearComponente();

    fixture.componentInstance.onBuscarInput('V-1');
    vi.advanceTimersByTime(300);

    const [evento, busqueda] = cuentaCobrarService.listar.mock.calls.at(-1) as [Record<string, unknown>, string];
    expect(busqueda).toBe('V-1');
    expect(evento['filtros']).toEqual({ filtro_estado: 'pendiente' });
    vi.useRealTimers();
  });

  it('"Ver" navega al detalle de la cuenta', async () => {
    await crearComponente();
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.componentInstance.irADetalle(cuentas[0]);

    expect(navigateSpy).toHaveBeenCalledWith(['/cuentas-cobrar', ulidDePrueba(1)]);
  });
});
