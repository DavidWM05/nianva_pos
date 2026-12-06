import { TestBed } from '@angular/core/testing';
import { SesionActualService, type Sesion } from '@nianva/domain-sesion';
import { ToastService } from '@nianva/ui-feedback';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { ConfiguracionTpvService } from '@nianva/domain-configuracion';
import { AtributoService } from '@nianva/domain-inventario';
import { TerminalListadoService } from '@nianva/domain-nucleo';
import { MetodoPagoService } from '@nianva/domain-tpv';
import { ConfiguradorTpvComponent } from './configurador-tpv.component';

// UI19-H5-10: «Heredar X» solo aparece cuando la terminal tiene un valor propio que quitar; si el
// valor ya viene del giro o del negocio, o ya se marcó para heredar, la acción no se ofrece.
const datos = {
  perfil_operativo: 'retail', vista_catalogo: 'lista', densidad: 'compacta',
  mostrar_imagenes: true, mostrar_sku: false, mostrar_existencias: true,
  modo_tactil: false, ancho_carrito: 32, formato_impresion: '80mm',
  impresion_automatica: false, mostrar_confirmacion: true, sonidos_activos: false,
  metodo_pago_predeterminado_id: 7, atributos_visibles: [12], herramientas: ['caja'],
  origen: {
    perfil_operativo: 'giro', vista_catalogo: 'terminal', densidad: 'giro', mostrar_imagenes: 'giro',
    mostrar_sku: 'giro', mostrar_existencias: 'giro', modo_tactil: 'giro', ancho_carrito: 'negocio',
    formato_impresion: 'giro', impresion_automatica: 'giro', mostrar_confirmacion: 'giro',
    sonidos_activos: 'giro', metodo_pago_predeterminado_id: 'giro', atributos_visibles: 'giro', herramientas: 'negocio',
  },
};

describe('ConfiguradorTpvComponent: heredar solo con valor propio', () => {
  async function crear(terminal: number | null) {
    TestBed.configureTestingModule({
      providers: [
        { provide: ConfiguracionTpvService, useValue: { obtener: vi.fn(() => of(datos)), guardar: vi.fn(() => of(datos)), restaurar: vi.fn(() => of(undefined)), copiar: vi.fn(() => of(datos)) } },
        { provide: ToastService, useValue: { error: vi.fn(), success: vi.fn() } },
        { provide: AtributoService, useValue: { conValores: () => of([]) } },
        { provide: MetodoPagoService, useValue: { listar: () => of([]) } },
        { provide: TerminalListadoService, useValue: { listar: () => of({ data: [], meta: { page: 1, rows: 100, total: 0 } }) } },
      ],
    });
    TestBed.inject(SesionActualService).establecer({ permisos: ['terminales.administrar', 'configuracion.ver', 'configuracion.editar'], modulos_activos: [], tpv: datos } as unknown as Sesion);
    const fixture = TestBed.createComponent(ConfiguradorTpvComponent);
    fixture.componentRef.setInput('terminal', terminal);
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const boton = (nombre: string) => Array.from(el.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === nombre);
    const clic = (nombre: string) => {
      boton(nombre)?.click();
      fixture.detectChanges();
    };
    const heredables = () => Array.from(el.querySelectorAll('button')).map((b) => b.textContent?.trim() ?? '').filter((t) => t.startsWith('Heredar '));
    return { boton, clic, heredables };
  }

  it('en la terminal solo ofrece heredar los valores propios de la terminal', async () => {
    const vista = await crear(4);
    vista.clic('Editar');
    expect(vista.heredables()).toEqual(['Heredar Vista del catálogo']);
  });

  it('al marcar un valor para heredar deja de ofrecer la acción', async () => {
    const vista = await crear(4);
    vista.clic('Editar');
    vista.clic('Heredar Vista del catálogo');
    expect(vista.boton('Heredar Vista del catálogo')).toBeUndefined();
  });

  it('en el negocio no ofrece heredar', async () => {
    const vista = await crear(null);
    vista.clic('Editar');
    expect(vista.heredables()).toEqual([]);
  });
  it('propone cinco minutos al activar el bloqueo automático', async () => {
    const vista = await crear(null);
    const guardar = TestBed.inject(ConfiguracionTpvService).guardar;
    vista.clic('Editar');
    expect(vista.boton('Activar bloqueo automático')).toBeDefined();
    vista.clic('Activar bloqueo automático');
    vista.clic('Guardar');
    expect(guardar).toHaveBeenLastCalledWith(null, { minutos_bloqueo: 5 });
  });
});
