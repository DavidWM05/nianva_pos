import { Type } from '@angular/core';
import { DeferBlockBehavior, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { AuditLogSource } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { BUSCADOR_CATEGORIA, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../core/buscadores-entidad.tokens';
import { proveedoresDePantalla } from '../../testing/proveedores-pantalla';
import { ClienteService, CrmAvanzadoService } from '@nianva/domain-crm';
import { ClientesRegistroComponent } from '../crm/pages/clientes-registro/clientes-registro.component';
import { CuponService, ReglaPrecioService } from '@nianva/domain-precios';
import { PreciosComponent } from './pages/precios/precios.component';

import { CuponesRegistroComponent } from './pages/cupones-registro/cupones-registro.component';
import { ReglasPrecioRegistroComponent } from './pages/reglas-precio-registro/reglas-precio-registro.component';

vi.stubGlobal('ResizeObserver', class { observe = vi.fn(); unobserve = vi.fn(); disconnect = vi.fn(); });

const paginas: { componente: Type<object>; nombre?: string; nuevo?: boolean }[] = [
  { componente: ClientesRegistroComponent },
  { componente: CuponesRegistroComponent, nombre: 'CuponCrearComponent', nuevo: true },
  { componente: CuponesRegistroComponent, nombre: 'CuponDetalleComponent' },
  { componente: PreciosComponent },
  { componente: ReglasPrecioRegistroComponent, nombre: 'ReglaPrecioCrearComponent', nuevo: true },
  { componente: ReglasPrecioRegistroComponent, nombre: 'ReglaPrecioDetalleComponent' },
];
for (const { componente, nombre, nuevo } of paginas) {
  describe(nombre ?? componente.name, () => {
    it('usa el encabezado del registro y conserva un solo h1', async () => {
      const buscador = { buscar: vi.fn().mockReturnValue(of([])), obtener: vi.fn() };
      await TestBed.configureTestingModule({
        imports: [componente],
        deferBlockBehavior: DeferBlockBehavior.Manual,
        providers: [
          ...proveedoresDePantalla(),
          { provide: ClienteService, useValue: { obtener: vi.fn().mockReturnValue(of({ cliente: { id: 1, nombre: 'Cliente', es_sistema: false }, permisos: { editar: false } })), ventas: vi.fn().mockReturnValue(of([])) } },
          { provide: CrmAvanzadoService, useValue: { interacciones: vi.fn().mockReturnValue(of([])), loyalty: vi.fn().mockReturnValue(of({ puntos_loyalty: 0, puntos_acumulados: 0, historial: [] })) } },
          { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(nuevo ? {} : { id: '1' }) } } },
          { provide: BUSCADOR_CATEGORIA, useValue: buscador },
          { provide: BUSCADOR_PRODUCTO, useValue: buscador },
          { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: vi.fn().mockReturnValue(of([])) } },
          { provide: AuditLogSource, useValue: { listar: vi.fn().mockReturnValue(of([])) } },
          { provide: CuponService, useValue: { listar: vi.fn().mockReturnValue(of({ data: [], total: 0, permisos: {} })), obtener: vi.fn().mockReturnValue(of({ cupon: { id: 1, codigo: 'PRUEBA', nombre: 'Prueba', tipo: 'porcentaje' }, permisos: { editar: false } })) } },
          { provide: ReglaPrecioService, useValue: { listar: vi.fn().mockReturnValue(of({ data: [], total: 0, permisos: {} })), obtener: vi.fn().mockReturnValue(of({ regla: { id: 1, nombre: 'Prueba', tipo: 'porcentaje', aplica_a: 'todo' }, permisos: { editar: false } })) } },
        ],
      }).compileComponents();
      const fixture = TestBed.createComponent(componente);
      fixture.detectChanges();
      const elemento: HTMLElement = fixture.nativeElement;
      expect(elemento.querySelector('ui-page-header, ui-registro-cabecera')).not.toBeNull();
      expect(elemento.querySelectorAll('h1')).toHaveLength(1);
    });
  });
}
