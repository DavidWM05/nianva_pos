import { Provider, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AltaRapidaProductoApiService } from '@nianva/domain-inventario';
import { Sesion, SesionActualService } from '@nianva/domain-sesion';
import proJson from '@nianva/domain-sesion/fixtures/pro.json';
import { of } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { BUSCADOR_CATEGORIA, BUSCADOR_UNIDAD_MEDIDA } from '../../../core/buscadores-entidad.tokens';
import type { ProductoRapidoCreado, SolicitudAltaRapida } from '../../../core/alta-rapida/alta-rapida-producto.token';
import { ParametrosPrecioService } from '../precio-sugerido/parametros-precio.service';
import { AltaRapidaProductoComponent } from './alta-rapida-producto.component';
import { AltaRapidaProductoService } from './alta-rapida-producto.service';

// D4: el modal de alta rápida (D16). En el TPV prellena el código escaneado y pide la existencia en
// tienda (D17) si el usuario puede cargarla; un servicio pide el costo, prellenado en 0 y visible.

const creado: ProductoRapidoCreado = {
  id: 90, variante_id: 91, nombre: 'Agua 1 L', tipo: 'inventariable', codigo_barras: '750999', precio_venta: '12.00', existencia: '5.000',
};

describe('AltaRapidaProductoComponent', () => {
  let fixture: ComponentFixture<AltaRapidaProductoComponent>;
  let crear: ReturnType<typeof vi.fn>;

  afterEach(() => document.querySelectorAll('.cdk-overlay-container').forEach((contenedor) => (contenedor.innerHTML = '')));

  async function abrir(permisos: string[], solicitud: SolicitudAltaRapida, extra: Provider[] = []) {
    crear = vi.fn(() => of(creado));
    TestBed.configureTestingModule({
      imports: [AltaRapidaProductoComponent],
      providers: [
        { provide: AltaRapidaProductoApiService, useValue: { crear } },
        { provide: BUSCADOR_CATEGORIA, useValue: { buscar: () => of([]), obtener: () => of(null) } },
        { provide: ParametrosPrecioService, useValue: { parametros: signal({ margen: null, tasaIva: '16.0000' }) } },
        ...extra,
      ],
    });
    TestBed.inject(SesionActualService).establecer({
      ...proJson.data, permisos, tpv: proJson.data.tpv as Sesion['tpv'], licencia: proJson.data.licencia as Sesion['licencia'],
    });
    fixture = TestBed.createComponent(AltaRapidaProductoComponent);
    fixture.detectChanges();
    let resultado: ProductoRapidoCreado | null | undefined;
    TestBed.inject(AltaRapidaProductoService).abrir(solicitud).subscribe((valor) => (resultado = valor));
    await estabilizar();

    return { resultado: () => resultado };
  }

  async function estabilizar() {
    for (let vuelta = 0; vuelta < 2; vuelta += 1) {
      fixture.detectChanges();
      await fixture.whenStable();
    }
    fixture.detectChanges();
  }

  const dialogo = () => document.querySelector<HTMLElement>('.cdk-overlay-container .ui-modal');
  const campo = (selector: string) => dialogo()?.querySelector<HTMLInputElement | HTMLSelectElement>(selector) ?? null;
  const boton = (texto: string) => Array.from(dialogo()?.querySelectorAll('button') ?? []).find((b) => b.textContent?.trim() === texto);

  async function escribir(selector: string, valor: string) {
    const elemento = campo(selector);
    if (!elemento) throw new Error('Sin campo ' + selector);
    elemento.value = valor;
    elemento.dispatchEvent(new Event(elemento instanceof HTMLSelectElement ? 'change' : 'input'));
    elemento.dispatchEvent(new Event('blur'));
    await estabilizar();
  }

  it('en el TPV prellena el código, pide la existencia y guarda con llave de idempotencia', async () => {
    const { resultado } = await abrir(['inventario.crear', 'inventario.editar'], { codigo: '750999', conExistencia: true });

    expect((campo('input[name="codigo"]') as HTMLInputElement).value).toBe('750999');
    await escribir('input[name="nombre"]', 'Agua 1 L');
    await escribir('ui-input-dinero[name="precio"] input', '12');
    await escribir('ui-input-dinero[name="costo"] input', '7');
    await escribir('ui-input-cantidad[name="existencia"] input', '5');
    boton('Guardar')?.click();
    await estabilizar();

    expect(crear).toHaveBeenCalledWith({
      nombre: 'Agua 1 L', tipo: 'inventariable', codigo_barras: '750999', precio_venta: 12, precio_compra: 7, existencia: 5,
    }, expect.stringMatching(/^[0-9A-Z]{26}$/));
    expect(resultado()).toEqual(creado);
    expect(TestBed.inject(AltaRapidaProductoService).pendiente()).toBeNull();
  });

  it('un servicio pide el costo prellenado en 0 y no pide existencia', async () => {
    await abrir(['inventario.crear', 'inventario.editar'], { conExistencia: true });
    await escribir('select[name="tipo"]', 'servicio');

    expect((campo('ui-input-dinero[name="costo"] input') as HTMLInputElement).value).toBe('$0.00');
    expect(campo('ui-input-cantidad[name="existencia"] input')).toBeNull();
  });

  it('sin inventario.editar no ofrece cargar existencia; tampoco desde la compra', async () => {
    await abrir(['inventario.crear'], { conExistencia: true });
    expect(campo('ui-input-cantidad[name="existencia"] input')).toBeNull();
  });

  it('cancelar no crea nada y devuelve null', async () => {
    const { resultado } = await abrir(['inventario.crear', 'inventario.editar'], { nombre: 'Copias', conExistencia: true });
    expect((campo('input[name="nombre"]') as HTMLInputElement).value).toBe('Copias');

    boton('Cancelar')?.click();
    await estabilizar();

    expect(crear).not.toHaveBeenCalled();
    expect(resultado()).toBeNull();
  });

  it('D5: la unidad nace con la del perfil y se manda con el alta', async () => {
    const unidades = [{ id: 1, nombre: 'Pieza', abreviatura: 'pz' }, { id: 2, nombre: 'Kilogramo', abreviatura: 'kg' }];
    await abrir(['inventario.crear'], { codigo: '750888', conExistencia: false }, [
      { provide: BUSCADOR_UNIDAD_MEDIDA, useValue: { buscar: () => of(unidades), obtener: () => of(null) } },
      { provide: ParametrosPrecioService, useValue: { parametros: signal({ margen: null, tasaIva: '16.0000', unidadPorDefecto: 'kg' }) } },
    ]);

    expect((campo('select[name="unidad"]') as HTMLSelectElement).selectedOptions[0]?.textContent?.trim()).toBe('Kilogramo (kg)');
    await escribir('input[name="nombre"]', 'Queso Oaxaca');
    await escribir('ui-input-dinero[name="precio"] input', '180');
    await escribir('ui-input-dinero[name="costo"] input', '120');
    boton('Guardar')?.click();
    await estabilizar();

    expect(crear).toHaveBeenCalledWith(expect.objectContaining({ nombre: 'Queso Oaxaca', unidad_medida_id: 2 }), expect.any(String));
  });
});
