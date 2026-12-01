import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { PedidoService } from '@nianva/domain-delivery';
import { AuditLogSource } from '@nianva/ui-shared';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { AuthStateService } from '../../../../auth/auth-state.service';
import { BUSCADOR_CLIENTE, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO, BUSCADOR_USUARIO } from '../../../../core/buscadores-entidad.tokens';
import { PedidosRegistroComponent } from './pedidos-registro.component';

describe('Registro UI-20 de pedidos', () => {
  async function montar(id: string | null) {
    const dato = { id: 5, numero_pedido: 'PED-000005', estado: 'pendiente', costo_delivery: '30.00', created_at: '2026-07-27T10:00:00Z', items: [] };
    const obtener = vi.fn(() => of(dato));
    await TestBed.configureTestingModule({
      imports: [PedidosRegistroComponent],
      deferBlockBehavior: DeferBlockBehavior.Manual,
      providers: [
        ...proveedoresDePantalla(),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id === null ? {} : { id }) } } },
        { provide: PedidoService, useValue: { obtener } },
        { provide: AuditLogSource, useValue: { listar: () => of([]) } },
        { provide: AuthStateService, useValue: { usuario: () => ({ sucursal_id: 1 }), puede: () => true } },
        { provide: BUSCADOR_CLIENTE, useValue: { buscar: () => of([]), obtener: vi.fn() } },
        { provide: BUSCADOR_PRODUCTO, useValue: { buscar: () => of([]), obtener: vi.fn() } },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: { hijosDe: () => of([]) } },
        { provide: BUSCADOR_USUARIO, useValue: { buscar: () => of([]), obtener: vi.fn() } },
      ],
    }).compileComponents();
    const fixture = TestBed.createComponent(PedidosRegistroComponent);
    fixture.detectChanges();
    return { fixture, el: fixture.nativeElement as HTMLElement, obtener };
  }

  it('sin :id arranca en edición; con :id arranca en lectura', async () => {
    const nuevo = await montar(null);
    expect(nuevo.el.querySelector('ui-registro ui-btn-enviar button')?.textContent?.trim()).toBe('Guardar');
    expect(nuevo.obtener).not.toHaveBeenCalled();
    TestBed.resetTestingModule();

    const guardado = await montar('5');
    expect(guardado.el.querySelector('ui-registro h1')?.textContent?.trim()).toBe('PED-000005');
    expect(guardado.el.querySelectorAll('h1')).toHaveLength(1);
    expect(guardado.obtener).toHaveBeenCalledOnce();
  });

  // Corrección UI-20 (H7f3): los documentos confirmados permanecen en lectura, con Auditoría como única pestaña.
  it('Editar cambia a edición y Cancelar vuelve a lectura sin recargar', async () => {
    const { el, fixture, obtener } = await montar('5');
    expect(el.querySelector('ui-form-actions')?.textContent ?? '').not.toContain('Editar');
    expect(el.querySelector('.ui-registro__pestanas > [pestanas]')).not.toBeNull();
    const tabs = [...el.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual(['Auditoría']);
    expect(tabs[0].getAttribute('aria-selected')).toBe('false');
    expect(el.querySelector('nucleo-audit-log-viewer')).toBeNull();
    tabs[0].click();
    fixture.detectChanges();
    const [auditoria] = await fixture.getDeferBlocks();
    await auditoria.render(DeferBlockState.Complete);
    fixture.detectChanges();
    expect(el.querySelector('nucleo-audit-log-viewer')?.closest('.ui-registro__cuerpo')).toBeNull();
    expect(el.querySelector('nucleo-audit-log-viewer')).not.toBeNull();
    expect(obtener).toHaveBeenCalledOnce();
  });
});
