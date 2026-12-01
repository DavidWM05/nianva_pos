import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { SesionActualService } from '@nianva/domain-sesion';
import { ListaPrecioListadoService } from '@nianva/domain-precios';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { BUSCADOR_CLIENTE, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../../core/buscadores-entidad.tokens';
import { ListaPrecioRegistroComponent } from './lista-precio-registro.component';

describe('ListaPrecioRegistroComponent', () => {
  async function crear(id: string | null) {
    const buscador = { buscar: () => of([]), obtener: vi.fn(), hijosDe: () => of([]) };
    await TestBed.configureTestingModule({
      imports: [ListaPrecioRegistroComponent],
      providers: [
        ...proveedoresDePantalla(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }) } } },
        { provide: SesionActualService, useValue: { sesion: () => ({ permisos: ['listas_precio.crear'] }) } },
        { provide: ListaPrecioListadoService, useValue: { obtener: () => of({ data: { id: 1, nombre: 'Mayoreo', activo: true, items: [], clientes: [] }, meta: { permisos: { editar: true } } }) } },
        { provide: BUSCADOR_CLIENTE, useValue: buscador },
        { provide: BUSCADOR_PRODUCTO, useValue: buscador },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: buscador },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(ListaPrecioRegistroComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('sin :id arranca en edición; con :id arranca en lectura', async () => {
    const nuevo = await crear(null);
    expect(nuevo.componentInstance['modo']()).toBe('edicion');

    TestBed.resetTestingModule();
    const guardado = await crear('1');
    expect(guardado.componentInstance['modo']()).toBe('lectura');
  });

  it('Editar cambia a edición y Cancelar vuelve a lectura sin recargar', async () => {
    const fixture = await crear('1');
    fixture.componentInstance['editar']();
    expect(fixture.componentInstance['modo']()).toBe('edicion');

    fixture.componentInstance['cancelar']();
    expect(fixture.componentInstance['modo']()).toBe('lectura');
  });
});
