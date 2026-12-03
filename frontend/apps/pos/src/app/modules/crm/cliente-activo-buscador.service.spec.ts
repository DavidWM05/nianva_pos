import { TestBed } from '@angular/core/testing';
import { ClienteService } from '@nianva/domain-crm';
import { firstValueFrom, of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { ClienteActivoBuscadorService } from './cliente-activo-buscador.service';

describe('ClienteActivoBuscadorService', () => {
  it('pide solo clientes activos al buscar para una nueva operacion', async () => {
    const listar = vi.fn().mockReturnValue(of({ data: [] }));
    TestBed.configureTestingModule({ providers: [{ provide: ClienteService, useValue: { listar } }] });

    await firstValueFrom(TestBed.inject(ClienteActivoBuscadorService).buscar('Ana'));

    expect(listar).toHaveBeenCalledWith(
      expect.objectContaining({ filtros: { filtro_activo: '1' } }),
      'Ana',
    );
  });
});
