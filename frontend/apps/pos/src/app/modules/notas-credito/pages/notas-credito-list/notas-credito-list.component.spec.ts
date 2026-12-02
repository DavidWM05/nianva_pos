import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_CLIENTE } from '../../../../core/buscadores-entidad.tokens';
import { NotaCredito, NotaCreditoService, NotasCreditoPagina } from '@nianva/domain-notas-credito';
import { NotasCreditoListComponent } from './notas-credito-list.component';
import { ulidDePrueba } from '../../../../testing/ulid-de-prueba';

describe('NotasCreditoListComponent', () => {
  let fixture: ComponentFixture<NotasCreditoListComponent>;
  let notaCreditoService: { listar: ReturnType<typeof vi.fn> };

  const notas: NotaCredito[] = [
    {
      id: ulidDePrueba(1),
      folio: 'D-1-3',
      cliente: { id: ulidDePrueba(9), nombre: 'Juan Pérez' },
      devolucion_id: ulidDePrueba(3),
      monto_original: '200.00',
      saldo_disponible: '200.00',
      fecha_expiracion: '2026-12-01',
      estado: 'activa',
      created_at: '2026-07-27T10:00:00Z',
    },
  ];

  function paginaCon(data: NotaCredito[] = notas): NotasCreditoPagina {
    return { data, total: data.length };
  }

  async function crearComponente(): Promise<void> {
    notaCreditoService = { listar: vi.fn().mockReturnValue(of(paginaCon())) };

    await TestBed.configureTestingModule({
      imports: [NotasCreditoListComponent],
      providers: [
        provideAnimationsAsync(),
        ...proveedoresDePantalla(),
        provideRouter([]),
        { provide: NotaCreditoService, useValue: notaCreditoService },
        { provide: BUSCADOR_CLIENTE, useValue: { buscar: vi.fn().mockReturnValue(of([])), obtener: (id: string) => of({ id, nombre: 'Cliente' }) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(NotasCreditoListComponent);
    fixture.detectChanges();
  }

  it('carga las notas de crédito al iniciar', async () => {
    await crearComponente();

    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texto).toContain('Juan Pérez');
    expect(notaCreditoService.listar).toHaveBeenCalledTimes(1);
  });

  it('seleccionar un cliente vuelve a pedir la lista con filtro_cliente_id', async () => {
    await crearComponente();

    fixture.componentInstance.onClienteSeleccionado(ulidDePrueba(9));

    expect(notaCreditoService.listar).toHaveBeenCalledTimes(2);
    expect(notaCreditoService.listar).toHaveBeenLastCalledWith(
      expect.objectContaining({ first: 0, filtros: { filtro_estado: '', filtro_cliente_id: ulidDePrueba(9) } }),
      '',
    );
  });

  it('envia estado, con saldo y vencidas al servicio', async () => {
    await crearComponente();

    fixture.componentInstance.onEstadoCambio('activa');
    fixture.componentInstance.onConSaldoSeleccion('1');
    fixture.componentInstance.onVencidasSeleccion('1');

    const [evento] = notaCreditoService.listar.mock.calls.at(-1) as [Record<string, unknown>, string];
    expect(evento['filtros']).toEqual({ filtro_estado: 'activa', filtro_con_saldo: true, filtro_vencidas: true });
  });

  it('envia la busqueda como q al servicio', async () => {
    vi.useFakeTimers();
    await crearComponente();

    fixture.componentInstance.onBuscarInput('DEV-1');
    vi.advanceTimersByTime(300);

    const [evento, busqueda] = notaCreditoService.listar.mock.calls.at(-1) as [Record<string, unknown>, string];
    expect(busqueda).toBe('DEV-1');
    expect(evento['filtros']).toEqual({ filtro_estado: '' });
    vi.useRealTimers();
  });

  it('"Ver" navega al detalle de la nota de crédito', async () => {
    await crearComponente();
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture.componentInstance.irADetalle(notas[0]);

    expect(navigateSpy).toHaveBeenCalledWith(['/notas-credito', ulidDePrueba(1)]);
  });
});
