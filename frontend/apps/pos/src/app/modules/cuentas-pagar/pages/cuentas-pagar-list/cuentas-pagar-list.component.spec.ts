import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { CuentaPagar, CuentaPagarService, CuentasPagarPagina } from '@nianva/domain-cuentas-pagar';
import { CuentasPagarListComponent } from './cuentas-pagar-list.component';
import { ulidDePrueba } from '../../../../testing/ulid-de-prueba';

describe('CuentasPagarListComponent', () => {
  let fixture: ComponentFixture<CuentasPagarListComponent>;
  let cuentaPagarService: { listar: ReturnType<typeof vi.fn> };

  const cuentas: CuentaPagar[] = [
    {
      id: ulidDePrueba(1),
      compra_id: ulidDePrueba(42),
      folio: 'CO-1-42',
      proveedor: { id: 7, razon_social: 'Textiles del Norte' },
      monto_total: '1000.00',
      saldo_pendiente: '1000.00',
      fecha_vencimiento: '2026-08-01',
      estado: 'pendiente',
      created_at: '2026-07-27T10:00:00Z',
    },
  ];

  function paginaCon(data: CuentaPagar[] = cuentas): CuentasPagarPagina {
    return { data, total: data.length };
  }

  async function crearComponente(): Promise<void> {
    cuentaPagarService = { listar: vi.fn().mockReturnValue(of(paginaCon())) };

    await TestBed.configureTestingModule({
      imports: [CuentasPagarListComponent],
      providers: [
        provideAnimationsAsync(),
        ...proveedoresDePantalla(),
        provideRouter([]),
        { provide: CuentaPagarService, useValue: cuentaPagarService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CuentasPagarListComponent);
    fixture.detectChanges();
  }

  it('carga las cuentas por pagar al iniciar', async () => {
    await crearComponente();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Textiles del Norte');
    expect(cuentaPagarService.listar).toHaveBeenCalledTimes(1);
  });

  it('cambiar el filtro de estado vuelve a pedir la lista con filtro_estado', async () => {
    await crearComponente();

    fixture.componentInstance.onEstadoCambio('pendiente');

    expect(cuentaPagarService.listar).toHaveBeenCalledTimes(2);
    expect(cuentaPagarService.listar).toHaveBeenLastCalledWith(
      expect.objectContaining({ first: 0, filtros: { filtro_estado: 'pendiente' } }),
      '',
    );
  });

  it('envia proveedor, fechas, vencidas y saldo al servicio', async () => {
    await crearComponente();

    fixture.componentInstance.onProveedorSeleccionado(7);
    fixture.componentInstance.onVencidasCambio(true);
    fixture.componentInstance.onFechaCambio({ desde: '2026-01-01', hasta: '2026-01-31' });
    fixture.componentInstance.onSaldoMinimoCambio(100);

    const [evento] = cuentaPagarService.listar.mock.calls.at(-1) as [Record<string, unknown>, string];
    expect(evento['filtros']).toEqual({
      filtro_estado: 'pendiente',
      vencidas: true,
      filtro_proveedor_id: 7,
      filtro_fecha_vencimiento_desde: '2026-01-01',
      filtro_fecha_vencimiento_hasta: '2026-01-31',
      filtro_saldo_pendiente_min: 100,
    });
  });

  it('envia la busqueda como q al servicio', async () => {
    vi.useFakeTimers();
    await crearComponente();

    fixture.componentInstance.onBuscarInput('CO-1');
    vi.advanceTimersByTime(300);

    const [evento, busqueda] = cuentaPagarService.listar.mock.calls.at(-1) as [Record<string, unknown>, string];
    expect(busqueda).toBe('CO-1');
    expect(evento['filtros']).toEqual({ filtro_estado: 'pendiente' });
    vi.useRealTimers();
  });

  it('"Ver" navega al detalle de la cuenta', async () => {
    await crearComponente();
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.componentInstance.irADetalle(cuentas[0]);

    expect(navigateSpy).toHaveBeenCalledWith(['/cuentas-pagar', ulidDePrueba(1)]);
  });
});
