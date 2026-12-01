import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CuponService, ListaPrecioListadoService, ReglaPrecioService } from '@nianva/domain-precios';
import { PantallaService } from '@nianva/ui-layout';
import { of } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { proveedoresDePantalla } from '../../testing/proveedores-pantalla';
import { CuponesListComponent } from './pages/cupones-list/cupones-list.component';
import { ListasPrecioListadoComponent } from './pages/listas-precio-listado/listas-precio-listado.component';
import { ReglasPrecioListComponent } from './pages/reglas-precio-list/reglas-precio-list.component';

describe('Listados de Precios en tarjetas', () => {
  const reglas = [
    { id: 1, nombre: 'Regla vigente', activo: true, tipo: 'porcentaje', aplica_a: 'todo' },
    { id: 2, nombre: 'Regla anterior', activo: false, tipo: 'porcentaje', aplica_a: 'todo' },
  ];
  const cupones = [
    { id: 1, nombre: 'Cupón vigente', codigo: 'VIGENTE', activo: true, tipo: 'porcentaje', porcentaje: '15' },
    { id: 2, nombre: 'Cupón anterior', codigo: 'ANTERIOR', activo: false, tipo: 'porcentaje', porcentaje: '20' },
  ];
  const listas = [
    { id: 1, nombre: 'Lista vigente', activo: true },
    { id: 2, nombre: 'Lista anterior', activo: false },
  ];
  const permisos = { crear: false, editar: false, eliminar: false };

  const casos = [
    { titulo: 'reglas', componente: ReglasPrecioListComponent, clave: 'Todo el catálogo', activa: 'Activa', inactiva: 'Inactiva' },
    { titulo: 'cupones', componente: CuponesListComponent, clave: 'Cupón vigente', activa: 'Activo', inactiva: 'Inactivo' },
    { titulo: 'listas', componente: ListasPrecioListadoComponent, clave: 'Lista vigente', activa: 'Activa', inactiva: 'Inactiva' },
  ];

  for (const { titulo, componente, clave, activa, inactiva } of casos) {
    it(`muestra datos clave y el estado de ${titulo} en cada tarjeta`, async () => {
      await TestBed.configureTestingModule({
        imports: [componente],
        providers: [
          ...proveedoresDePantalla(),
          { provide: PantallaService, useValue: { angosta: signal(true) } },
          { provide: ReglaPrecioService, useValue: { listar: () => of({ data: reglas, total: 2, permisos }) } },
          { provide: CuponService, useValue: { listar: () => of({ data: cupones, total: 2, permisos }) } },
          { provide: ListaPrecioListadoService, useValue: { listar: () => of({ data: listas, meta: { total: 2, page: 1, rows: 25, filtros_aplicados: {}, permisos } }) } },
        ],
      }).compileComponents();

      const fixture = TestBed.createComponent<unknown>(componente);
      fixture.detectChanges();
      const pantalla = fixture.nativeElement as HTMLElement;
      const tarjetas = pantalla.querySelectorAll('.ui-tabla__tarjeta');
      expect(tarjetas).toHaveLength(2);
      expect(tarjetas[0].textContent).toContain(clave);
      expect(tarjetas[0].textContent).toContain(activa);
      expect(tarjetas[1].textContent).toContain(inactiva);
      expect(tarjetas[1].classList.contains('ui-tabla__tarjeta--inactiva')).toBe(true);
    });
  }
});

