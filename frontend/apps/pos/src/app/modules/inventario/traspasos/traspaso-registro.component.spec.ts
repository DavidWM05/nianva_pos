import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { ProductoService, TraspasoService } from '@nianva/domain-inventario';
import { Sesion, SesionActualService } from '@nianva/domain-sesion';
import proJson from '@nianva/domain-sesion/fixtures/pro.json';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { ConfirmDialogService, ToastService } from '@nianva/ui-shared';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO } from '../../../core/buscadores-entidad.tokens';
import { ImprimirDocumentoService } from '../../../core/impresos/imprimir-documento.service';
import { TraspasoRegistroComponent } from './traspaso-registro.component';

// C4: alta y registro del traspaso. El alta envía desde la sucursal del usuario (301 en la sesión
// pro) a otra sucursal activa; el registro recibe con faltante (piezas y pesos), cancela con
// confirmación e imprime la remisión. Qué acciones se ven depende del estado y de la sucursal.

const MI_SUCURSAL = 301;
const linea = {
  id: 'L1', variante_id: 5, producto_nombre: 'Queso fresco', variante_nombre: '1 kg', codigo_barras: '750100',
  cantidad_enviada: '3.000', cantidad_recibida: null, cantidad_faltante: null, costo_unitario: '4.50', valor_faltante: null,
  lotes: [{ codigo: 'L-A', fecha_caducidad: '2027-01-15', cantidad: '3.000' }],
};
const traspaso = {
  id: 'T1', folio: 'TR-1-7', estado: 'en_transito', sucursal_origen_id: 7, sucursal_destino_id: MI_SUCURSAL,
  sucursal_origen_nombre: 'Norte', sucursal_destino_nombre: 'Sucursal principal', enviado_en: '2026-12-07T10:00:00Z',
  recibido_en: null, cancelado_en: null, enviado_por_nombre: 'Elena Envía', recibido_por_nombre: null,
  cancelado_por_nombre: null, valor_faltante: null, lineas: [linea],
};
const TODOS = ['inventario.ver', 'inventario.traspasar', 'inventario.recibir_traspaso'];

describe('TraspasoRegistroComponent', () => {
  let servicio: Record<string, ReturnType<typeof vi.fn>>;
  let confirmar: ReturnType<typeof vi.fn>;
  let toastError: ReturnType<typeof vi.fn>;
  let imprimir: ReturnType<typeof vi.fn>;

  function configurar(id: string | null) {
    servicio = {
      obtener: vi.fn(() => of(traspaso)),
      sucursales: vi.fn(() => of([{ id: 7, nombre: 'Norte' }, { id: MI_SUCURSAL, nombre: 'Sucursal principal' }, { id: 9, nombre: 'Sur' }])),
      enviar: vi.fn(() => of({ ...traspaso, id: 'NUEVO' })),
      recibir: vi.fn(() => of({ ...traspaso, estado: 'recibido' })),
      cancelar: vi.fn(() => of({ ...traspaso, estado: 'cancelado' })),
    };
    confirmar = vi.fn(() => Promise.resolve(true));
    toastError = vi.fn();
    imprimir = vi.fn(() => of(undefined));
    TestBed.configureTestingModule({
      imports: [TraspasoRegistroComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } } },
        { provide: TraspasoService, useValue: servicio },
        { provide: ProductoService, useValue: {
          listar: vi.fn(() => of({ data: [{ id: 40, nombre: 'Queso fresco', maneja_lotes: false }], total: 1 })),
        } },
        { provide: BUSCADOR_PRODUCTO, useValue: {} },
        { provide: BUSCADOR_VARIANTE_DE_PRODUCTO, useValue: {
          hijosDe: vi.fn(() => of([{ id: 5, nombre: '1 kg', codigo: '750100', stock_actual: 12 }, { id: 6, nombre: '2 kg', codigo: '750200', stock_actual: 4 }])),
        } },
        { provide: ConfirmDialogService, useValue: { confirm: confirmar } },
        { provide: ToastService, useValue: { error: toastError, success: vi.fn() } },
        { provide: ImprimirDocumentoService, useValue: { disponible: true, imprimiendo: () => false, imprimir } },
        { provide: REGISTRO_NAVEGACION, useValue: [{ clave: 'traspasos-inventario', ruta: 'inventario/traspasos', nombre: 'Traspasos', icono: 'pi pi-truck' }] },
      ],
    });
  }

  async function crear(permisos = TODOS) {
    TestBed.inject(SesionActualService).establecer({
      ...proJson.data, permisos, tpv: proJson.data.tpv as Sesion['tpv'], licencia: proJson.data.licencia as Sesion['licencia'],
    });
    const fixture = TestBed.createComponent(TraspasoRegistroComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  function boton(el: HTMLElement, texto: string): HTMLButtonElement | undefined {
    return Array.from(el.querySelectorAll('button')).find((item) => item.textContent?.trim() === texto);
  }

  async function escribir(fixture: { detectChanges(): void; whenStable(): Promise<unknown> }, campo: HTMLInputElement, valor: string) {
    campo.value = valor;
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  describe('alta', () => {
    beforeEach(() => configurar(null));

    it('el destino ofrece las otras sucursales, nunca la de origen', async () => {
      const { el } = await crear();
      const destino = el.querySelector<HTMLSelectElement>('select[name="destino"]');

      expect(el.textContent).toContain('Sucursal principal');
      expect(Array.from(destino?.options ?? []).map(({ textContent }) => textContent?.trim())).toEqual(['Selecciona el destino', 'Norte', 'Sur']);
    });

    it('el escáner agrega la variante con la existencia del origen y envía con llave', async () => {
      const { fixture, el } = await crear();
      const destino = el.querySelector<HTMLSelectElement>('select[name="destino"]');
      if (!destino) throw new Error('Sin destino');
      destino.value = destino.options[2].value;
      destino.dispatchEvent(new Event('change'));
      const codigo = el.querySelector<HTMLInputElement>('input[name="codigo"]');
      if (!codigo) throw new Error('Sin escáner');
      await escribir(fixture, codigo, '750200');
      codigo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      await fixture.whenStable();
      fixture.detectChanges();

      expect(el.textContent).toContain('Existencia en origen: 4');
      boton(el, 'Agregar línea')?.click();
      fixture.detectChanges();
      expect(el.querySelector('ui-lineas')?.textContent).toContain('Queso fresco (2 kg)');

      el.querySelector('form')?.dispatchEvent(new Event('submit'));
      await fixture.whenStable();

      expect(servicio['enviar']).toHaveBeenCalledWith({ sucursal_destino_id: 9, lineas: [{ variante_id: 6, cantidad: 1 }] }, expect.any(String));
      expect(TestBed.inject(Router).url).toBeDefined();
    });

    it('explica el rechazo por misma sucursal, stock insuficiente o caducado', async () => {
      const casos: [string, string][] = [
        ['traspaso_misma_sucursal', 'El destino debe ser otra sucursal.'],
        ['stock_insuficiente', 'No hay existencia suficiente en el origen para alguna línea.'],
        ['stock_caducado', 'Algún lote disponible está caducado y no se puede traspasar.'],
      ];
      for (const [codigo] of casos) {
        servicio['enviar'].mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 422, error: { error_code: codigo, message: 'x' } })));
      }
      const { fixture, el } = await crear();
      const destino = el.querySelector<HTMLSelectElement>('select[name="destino"]');
      const codigoCampo = el.querySelector<HTMLInputElement>('input[name="codigo"]');
      if (!destino || !codigoCampo) throw new Error('Sin formulario');
      destino.value = destino.options[1].value;
      destino.dispatchEvent(new Event('change'));
      await escribir(fixture, codigoCampo, '750100');
      codigoCampo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      await fixture.whenStable();
      fixture.detectChanges();
      boton(el, 'Agregar línea')?.click();
      fixture.detectChanges();

      for (const [, mensaje] of casos) {
        el.querySelector('form')?.dispatchEvent(new Event('submit'));
        await fixture.whenStable();
        expect(toastError).toHaveBeenLastCalledWith(mensaje);
      }
    });
  });

  describe('alta con sucursales.todas', () => {
    beforeEach(() => {
      configurar(null);
      TestBed.overrideProvider(ProductoService, { useValue: {
        listar: vi.fn(() => of({ data: [{ id: 40, nombre: 'Queso fresco', maneja_lotes: false }], total: 1 })),
        obtener: vi.fn(() => of({ producto: { id: 40, nombre: 'Queso fresco', variantes: [
          { id: 5, stock: [{ sucursal_id: 7, sucursal_nombre: 'Norte', stock_actual: '8.000', stock_minimo: '0.000' }] },
          { id: 6, stock: [
            { sucursal_id: 7, sucursal_nombre: 'Norte', stock_actual: '2.000', stock_minimo: '0.000' },
            { sucursal_id: MI_SUCURSAL, sucursal_nombre: 'Sucursal principal', stock_actual: '4.000', stock_minimo: '0.000' },
          ] },
        ] } })),
      } });
    });

    function elegir(fixture: { detectChanges(): void }, select: HTMLSelectElement | null, texto: string) {
      if (!select) throw new Error('Sin selector');
      const indice = Array.from(select.options).findIndex(({ textContent }) => textContent?.trim() === texto);
      select.value = select.options[indice].value;
      select.dispatchEvent(new Event('change'));
      fixture.detectChanges();
    }

    function nombres(select: HTMLSelectElement | null) {
      return Array.from(select?.options ?? []).map(({ textContent }) => textContent?.trim());
    }

    it('sin el permiso no ofrece elegir el origen', async () => {
      const { el } = await crear();

      expect(el.querySelector('select[name="origen"]')).toBeNull();
    });

    it('elige el origen entre las sucursales activas, la suya por defecto, y el destino lo excluye', async () => {
      const { fixture, el } = await crear([...TODOS, 'sucursales.todas']);
      const origen = el.querySelector<HTMLSelectElement>('select[name="origen"]');
      const destino = el.querySelector<HTMLSelectElement>('select[name="destino"]');

      expect(nombres(origen)).toEqual(['Norte', 'Sucursal principal', 'Sur']);
      expect(origen?.selectedOptions[0]?.textContent?.trim()).toBe('Sucursal principal');
      expect(nombres(destino)).toEqual(['Selecciona el destino', 'Norte', 'Sur']);

      elegir(fixture, destino, 'Norte');
      elegir(fixture, origen, 'Norte');
      await fixture.whenStable();
      fixture.detectChanges();

      expect(nombres(destino)).toEqual(['Selecciona el destino', 'Sucursal principal', 'Sur']);
      expect(destino?.selectedOptions[0]?.textContent?.trim()).toBe('Selecciona el destino');
    });

    it('muestra la existencia del origen elegido y lo envía como sucursal_id', async () => {
      const { fixture, el } = await crear([...TODOS, 'sucursales.todas']);
      elegir(fixture, el.querySelector<HTMLSelectElement>('select[name="origen"]'), 'Norte');
      elegir(fixture, el.querySelector<HTMLSelectElement>('select[name="destino"]'), 'Sur');
      const codigo = el.querySelector<HTMLInputElement>('input[name="codigo"]');
      if (!codigo) throw new Error('Sin escáner');
      await escribir(fixture, codigo, '750200');
      codigo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      await fixture.whenStable();
      fixture.detectChanges();

      expect(el.textContent).toContain('Existencia en origen: 2');
      boton(el, 'Agregar línea')?.click();
      fixture.detectChanges();

      el.querySelector('form')?.dispatchEvent(new Event('submit'));
      await fixture.whenStable();

      expect(servicio['enviar']).toHaveBeenCalledWith(
        { sucursal_id: 7, sucursal_destino_id: 9, lineas: [{ variante_id: 6, cantidad: 1 }] },
        expect.any(String),
      );
    });
  });

  describe('registro', () => {
    beforeEach(() => configurar('T1'));

    it('muestra encabezado, líneas y lotes enviados', async () => {
      const { el } = await crear();

      for (const texto of ['TR-1-7', 'En tránsito', 'Norte', 'Sucursal principal', 'Elena Envía', 'Queso fresco (1 kg)', 'Lotes enviados', 'L-A']) {
        expect(el.textContent).toContain(texto);
      }
    });

    it('las líneas van en su sección y la pestaña muestra solo los lotes enviados', async () => {
      const { el } = await crear();

      expect(Array.from(el.querySelectorAll('[role="tab"]'), (tab) => tab.textContent?.trim())).toEqual(['Lotes enviados']);
      expect(el.querySelector('[role="tabpanel"]')?.textContent).toContain('L-A');
    });

    it('el destino recibe: propone lo enviado y resalta el faltante en piezas y pesos', async () => {
      const { fixture, el } = await crear();
      expect(boton(el, 'Cancelar traspaso')).toBeUndefined();
      boton(el, 'Recibir')?.click();
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();

      const recibida = el.querySelector<HTMLInputElement>('.traspaso-recepcion input');
      expect(recibida?.value).toBe('3');
      if (!recibida) throw new Error('Sin captura');
      await escribir(fixture, recibida, '2');

      expect(el.querySelector('.traspaso-recepcion strong')?.textContent).toContain('1');
      expect(el.querySelector('ui-alert')?.textContent).toContain('$4.50');

      boton(el, 'Confirmar recepción')?.click();
      await fixture.whenStable();

      expect(confirmar).toHaveBeenCalled();
      expect(servicio['recibir']).toHaveBeenCalledWith('T1', { lineas: [{ variante_id: 5, cantidad: 2 }] }, expect.any(String));
    });

    it('el origen cancela tras confirmar; sin confirmar no cancela', async () => {
      servicio['obtener'].mockReturnValue(of({ ...traspaso, sucursal_origen_id: MI_SUCURSAL, sucursal_destino_id: 7 }));
      const { fixture, el } = await crear();
      expect(boton(el, 'Recibir')).toBeUndefined();

      confirmar.mockResolvedValueOnce(false);
      boton(el, 'Cancelar traspaso')?.click();
      await fixture.whenStable();
      expect(servicio['cancelar']).not.toHaveBeenCalled();

      boton(el, 'Cancelar traspaso')?.click();
      await fixture.whenStable();
      expect(servicio['cancelar']).toHaveBeenCalledWith('T1', expect.any(String));
    });

    it('recibido no ofrece acciones; imprime la remisión en ticket o carta', async () => {
      servicio['obtener'].mockReturnValue(of({ ...traspaso, estado: 'recibido', valor_faltante: '0.00' }));
      const { el } = await crear();

      expect(boton(el, 'Recibir')).toBeUndefined();
      expect(boton(el, 'Cancelar traspaso')).toBeUndefined();
      boton(el, 'Imprimir carta')?.click();
      boton(el, 'Imprimir ticket')?.click();

      expect(imprimir).toHaveBeenCalledWith({ tipo: 'traspaso', traspaso: 'T1' }, 'carta');
      expect(imprimir).toHaveBeenCalledWith({ tipo: 'traspaso', traspaso: 'T1' }, 'ticket-80');
    });
  });
});
