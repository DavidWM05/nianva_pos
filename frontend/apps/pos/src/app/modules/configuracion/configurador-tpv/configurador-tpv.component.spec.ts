import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { SesionActualService, type Sesion } from '@nianva/domain-sesion';
import { ToastService } from '@nianva/ui-feedback';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { ConfiguracionTpvService } from '@nianva/domain-configuracion';
import { AtributoService } from '@nianva/domain-inventario';
import { TerminalListadoService } from '@nianva/domain-nucleo';
import { MetodoPagoService } from '@nianva/domain-tpv';
import { ConfiguradorTpvComponent } from './configurador-tpv.component';

const datos = {
  perfil_operativo: 'retail', vista_catalogo: 'lista', densidad: 'compacta',
  mostrar_imagenes: true, mostrar_sku: false, mostrar_existencias: true,
  modo_tactil: false, ancho_carrito: 32, formato_impresion: '80mm',
  impresion_automatica: false, mostrar_confirmacion: true, sonidos_activos: false,
  metodo_pago_predeterminado_id: 7, atributos_visibles: [12], herramientas: ['caja'],
  origen: { perfil_operativo: 'giro', vista_catalogo: 'terminal', atributos_visibles: 'negocio', metodo_pago_predeterminado_id: 'giro' },
};

async function crear(permisos: string[], terminal: number | null = null) {
  const servicio = {
    obtener: vi.fn(() => of(datos)),
    guardar: vi.fn(() => of(datos)),
    restaurar: vi.fn(() => of(undefined)),
    copiar: vi.fn(() => of(datos)),
  };
  const toast = { error: vi.fn(), success: vi.fn() };
  TestBed.configureTestingModule({
    providers: [
      { provide: ConfiguracionTpvService, useValue: servicio },
      { provide: ToastService, useValue: toast },
      { provide: AtributoService, useValue: { conValores: () => of([]) } },
      { provide: MetodoPagoService, useValue: { listar: () => of([]) } },
      { provide: TerminalListadoService, useValue: { listar: () => of({data: [{id: 9, nombre: 'Caja 9'}], meta: {page: 1, rows: 100, total: 1}}) } },
    ],
  });
  const sesion = TestBed.inject(SesionActualService);
  sesion.establecer({ permisos, modulos_activos: [], tpv: datos } as unknown as Sesion);
  const fixture = TestBed.createComponent(ConfiguradorTpvComponent);
  fixture.componentRef.setInput('terminal', terminal);
  const el = fixture.nativeElement as HTMLElement;
  fixture.detectChanges();
  await fixture.whenStable();
  function boton(nombre: string) {
    return Array.from(el.querySelectorAll('button')).find((b) => (b.getAttribute('aria-label') ?? b.textContent?.trim()) === nombre);
  }
  function clic(nombre: string) {
    const b = boton(nombre);
    expect(b, nombre).toBeDefined();
    b?.click();
    fixture.detectChanges();
  }
  return { el, clic, boton, servicio, sesion, toast, detectarCambios: () => fixture.detectChanges() };
}

describe('ConfiguradorTpvComponent', () => {
  it('exige los permisos de lectura y edición en negocio y administración en terminal', async () => {
    const lectura = await crear(['configuracion.ver']);
    expect(lectura.servicio.obtener).toHaveBeenCalledWith(null);
    expect(lectura.boton('Editar')).toBeUndefined();
    TestBed.resetTestingModule();
    const terminal = await crear(['configuracion.ver', 'configuracion.editar'], 4);
    expect(terminal.servicio.obtener).not.toHaveBeenCalled();
  });

  it('publica los orígenes del giro, negocio y terminal', async () => {
    const vista = await crear(['terminales.administrar'], 4);
    expect(vista.el.textContent).toContain('Origen: Giro');
    expect(vista.el.textContent).toContain('Origen: Negocio');
    expect(vista.el.textContent).toContain('Origen: Terminal');
  });

  it('restaura una propiedad con null y todas con el endpoint de restauración', async () => {
    const vista = await crear(['terminales.administrar'], 4);
    vista.clic('Editar');
    vista.clic('Heredar Vista del catálogo');
    vista.clic('Guardar');
    expect(vista.servicio.guardar).toHaveBeenCalledWith(4, { vista_catalogo: null });
    vista.clic('Editar');
    vista.clic('Restaurar toda la herencia');
    vista.clic('Confirmar restauración');
    expect(vista.servicio.restaurar).toHaveBeenCalledWith(4);
  });

  it('copia desde una terminal de origen seleccionada', async () => {
    const vista = await crear(['terminales.administrar'], 4);
    vista.clic('Editar');
    const origen = vista.el.querySelector<HTMLSelectElement>('select[aria-label="Terminal de origen"]');
    expect(origen).not.toBeNull();
    if (origen) {
      origen.value = '9';
      origen.dispatchEvent(new Event('change'));
      vista.detectarCambios();
    }
    vista.clic('Copiar configuración');
    vista.clic('Confirmar copia');
    expect(vista.servicio.copiar).toHaveBeenCalledWith(4, 9);
  });

  it('distingue heredar herramientas de guardar una lista vacía', async () => {
    const vista = await crear(['terminales.administrar'], 4);
    vista.clic('Editar');
    vista.clic('Quitar Caja');
    vista.clic('Guardar');
    expect(vista.servicio.guardar).toHaveBeenLastCalledWith(4, { herramientas: [] });
    vista.clic('Editar');
    vista.clic('Heredar Herramientas');
    vista.clic('Guardar');
    expect(vista.servicio.guardar).toHaveBeenLastCalledWith(4, { herramientas: null });
  });

  it('previsualiza y guarda sin alterar la configuración de la venta en curso', async () => {
    const vista = await crear(['configuracion.ver', 'configuracion.editar']);
    const tpv = vista.sesion.sesion()?.tpv;
    vista.clic('Editar');
    vista.clic('Quitar Caja');
    vista.clic('Vista previa');
    expect(vista.servicio.guardar).not.toHaveBeenCalled();
    vista.clic('Guardar');
    expect(vista.servicio.guardar).toHaveBeenCalledWith(null, { herramientas: [] });
    expect(vista.sesion.sesion()?.tpv).toBe(tpv);
    expect(vista.el.textContent).toContain('recarga la página');
  });

  it('distingue sin permiso y muestra el mensaje del servidor para otros errores', async () => {
    const vista = await crear(['configuracion.ver', 'configuracion.editar']);
    vista.clic('Editar');
    vista.clic('Quitar Caja');
    vista.servicio.guardar.mockReturnValueOnce(throwError(() =>
      new HttpErrorResponse({ status: 403, error: { error_code: 'sin_permiso', message: 'Denegado' } }),
    ));
    vista.clic('Guardar');
    expect(vista.toast.error).toHaveBeenLastCalledWith('Ya no tienes permiso para guardar esta configuración.');
    vista.servicio.guardar.mockReturnValueOnce(throwError(() =>
      new HttpErrorResponse({ status: 422, error: { message: 'Revisa la configuración.' } }),
    ));
    vista.clic('Guardar');
    expect(vista.toast.error).toHaveBeenLastCalledWith('Revisa la configuración.');
  });

  it('muestra los atributos en solo lectura y explica que requiere inventario.ver', async () => {
    const vista = await crear(['configuracion.ver', 'configuracion.editar']);
    vista.clic('Editar');
    expect(vista.el.textContent).toContain('Atributo 12');
    expect(vista.el.textContent).toContain('Requiere permiso para ver atributos');
    expect(vista.el.querySelector('select[aria-label="Agregar atributo"]')).toBeNull();
  });

  it('muestra el método de pago en solo lectura y explica que requiere metodos_pago.ver', async () => {
    const vista = await crear(['configuracion.ver', 'configuracion.editar']);
    vista.clic('Editar');
    expect(vista.el.textContent).toContain('Método de pago 7');
    expect(vista.el.textContent).toContain('Requiere permiso para ver métodos de pago');
    expect(vista.el.querySelector('select[aria-label="Método de pago predeterminado"]')).toBeNull();
  });

  it('omite los campos restringidos al guardar y conserva sus valores y su origen', async () => {
    const vista = await crear(['terminales.administrar'], 4);
    vista.clic('Editar');
    vista.clic('Quitar Caja');
    vista.clic('Guardar');
    expect(vista.servicio.guardar).toHaveBeenCalledWith(4, { herramientas: [] });
    expect(vista.el.textContent).toContain('Atributo 12');
    expect(vista.el.textContent).toContain('Método de pago 7');
    expect(vista.el.textContent).toContain('Origen: Negocio');
    expect(vista.el.textContent).toContain('Origen: Giro');
  });

  it('asocia el campo en edición con ui-campo y muestra el origen como insignia', async () => {
    const vista = await crear(['configuracion.ver', 'configuracion.editar']);
    vista.clic('Editar');
    const campo = Array.from(vista.el.querySelectorAll('ui-campo')).find(
      (elemento) => elemento.querySelector('label')?.textContent?.trim() === 'Perfil operativo',
    );
    expect(campo?.querySelector('[role="combobox"]')).toBeTruthy();
    expect(campo?.querySelector('ui-badge')?.textContent?.trim()).toBe('Origen: Giro');
  });
});
