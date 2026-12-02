import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { Cliente, ClienteService, ClientesPagina } from '@nianva/domain-crm';
import { ClienteBuscadorService } from './cliente-buscador.service';

describe('ClienteBuscadorService', () => {
  const cliente: Cliente = {
    id: '01J00000000000000000000000',
    nombre: 'Ana',
    documento_fiscal: null,
    telefono: null,
    correo: null,
    direccion: null,
    activo: true,
    es_sistema: false,
    fecha_registro: '2026-01-01T00:00:00Z',
  };

  function paginaCon(data: Cliente[]): ClientesPagina {
    return { data, total: data.length, permisos: { crear: true, editar: true, eliminar: true } };
  }

  it('busca todos los estados para no ocultar inactivos al consumidor historico', async () => {
    const listar = vi.fn().mockReturnValue(of(paginaCon([cliente])));
    TestBed.configureTestingModule({ providers: [{ provide: ClienteService, useValue: { listar } }] });
    const servicio = TestBed.inject(ClienteBuscadorService);

    const resultado = await servicio.buscar('Ana').toPromise();

    expect(listar).toHaveBeenCalledWith(
      expect.objectContaining({ first: 0, rows: 10, filtros: { filtro_activo: '' } }),
      'Ana',
    );
    expect(resultado).toEqual([cliente]);
  });
});
