import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { ConteoInventarioService, LoteInventarioListadoService, ProductoService } from '@nianva/domain-inventario';
import { REGISTRO_NAVEGACION } from '@nianva/ui-layout';
import { ToastService } from '@nianva/ui-shared';
import { of, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BUSCADOR_CATEGORIA, BUSCADOR_DEPARTAMENTO, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO,
} from '../../../core/buscadores-entidad.tokens';
import { ConteoRegistroComponent } from './conteo-registro.component';

describe('Registro de conteo', () => {
  const revision = vi.fn(() => of({
    productos_no_contados: 3,
    lineas: [{ id: 'linea', cantidad_diferencia: '-2.000', valor: '-8.00' }],
    resumen: {
      cantidad_sobrante: '0.000', cantidad_faltante: '2.000', cantidad_neta: '-2.000',
      valor_sobrante: '0.00', valor_faltante: '8.00', valor_neto: '-8.00',
    },
  }));
  const ejecutar = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      imports: [ConteoRegistroComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: 'conteo' }) } } },
        { provide: ConteoInventarioService, useValue: { revision, ejecutar, obtener: () => of({
          id: 'conteo', folio: 'IF-1', estado: 'borrador', alcance: 'total', ciego: false,
          lineas: [{ id: 'linea', variante_id: 1, contado: '8.000', existencia_al_capturar: '10.000', cantidad_diferencia: '-2.000' }],
        }) } },
        { provide: LoteInventarioListadoService, useValue: {} },
        { provide: ProductoService, useValue: {} },
        { provide: ToastService, useValue: { error: vi.fn() } },
        { provide: REGISTRO_NAVEGACION, useValue: [{ clave: 'conteos-inventario', ruta: 'inventario/conteos', nombre: 'Conteos', icono: 'pi pi-list' }] },
        ...[BUSCADOR_CATEGORIA, BUSCADOR_DEPARTAMENTO, BUSCADOR_PRODUCTO, BUSCADOR_VARIANTE_DE_PRODUCTO]
          .map((provide) => ({ provide, useValue: {} })),
      ],
    });
  });

  async function abrir(texto: string): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(ConteoRegistroComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const elemento = fixture.nativeElement as HTMLElement;
    const boton = Array.from(elemento.querySelectorAll('button')).find((item) => item.textContent?.trim() === texto);
    expect(boton).toBeDefined();
    boton?.click();
    await fixture.whenStable();
    fixture.detectChanges();

    return elemento;
  }

  it('conserva la segunda variante y su cantidad al terminar el guardado anterior', async () => {
    const respuesta = new Subject<unknown>();
    const servicio = TestBed.inject(ConteoInventarioService);
    const capturar = vi.fn().mockReturnValueOnce(respuesta).mockReturnValueOnce(servicio.obtener('conteo'));
    Object.assign(servicio, { capturar });
    Object.assign(TestBed.inject(ProductoService), { listar: () => of({ data: [{ id: 2 }] }) });
    Object.assign(TestBed.inject(BUSCADOR_VARIANTE_DE_PRODUCTO), {
      hijosDe: () => of([{ id: 22, nombre: 'Segunda', codigo: 'NEGATIVO' }]),
    });

    const fixture = TestBed.createComponent(ConteoRegistroComponent);
    await fixture.whenStable();
    const registro = fixture.componentInstance;
    await registro['elegirVariante'](11);
    registro['cantidad'].set('12');
    const guardado = registro['capturar']();

    registro['codigo'].set('NEGATIVO');
    await registro['escanear']();
    registro['cantidad'].set('8');
    respuesta.next({ id: 'conteo', estado: 'borrador', folio: 'IF-1' });
    await guardado;

    expect(registro['variante']()).toBe(22);
    expect(registro['cantidad']()).toBe('8');
    await registro['capturar']();
    expect(capturar).toHaveBeenLastCalledWith('conteo', {
      modo: 'sumar', lineas: [{ variante_id: 22, contado: 8 }],
    });
  });

  it('muestra el resumen valorizado antes de aplicar', async () => {
    const elemento = await abrir('Revisar y aplicar');

    expect(revision).toHaveBeenCalledWith('conteo');
    expect(elemento.textContent).toContain('Resumen de diferencias');
    expect(elemento.textContent).toContain('8.00');
    expect(ejecutar).not.toHaveBeenCalled();
  });

  it('pide confirmación con el número de productos no contados', async () => {
    const elemento = await abrir('Marcar no contados como 0');

    expect(revision).toHaveBeenCalledWith('conteo');
    expect(elemento.textContent).toContain('3 productos');
    expect(ejecutar).not.toHaveBeenCalled();
  });
});
