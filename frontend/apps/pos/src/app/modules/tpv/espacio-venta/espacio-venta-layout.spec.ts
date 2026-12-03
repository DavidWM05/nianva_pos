import { readFileSync } from 'node:fs';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { provideRouter } from '@angular/router';
import { CajaService } from '@nianva/domain-tpv';
import { SesionActualService } from '@nianva/domain-sesion';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { AuthService } from '../../../auth/auth.service';
import { BloqueoSesionService } from '../../../auth/bloqueo-sesion.service';
import { ToastService } from '@nianva/ui-shared';
import { AccionesEspacioVentaService } from './acciones-espacio-venta.service';
import { EspacioVentaLayoutComponent } from './espacio-venta-layout.component';

describe('EspacioVentaLayoutComponent', () => {
  async function crear() {
    const acciones = {
      buscar: vi.fn(),
      cobrar: vi.fn(),
      cancelarLinea: vi.fn(),
      cancelarVenta: vi.fn(),
    };
    await TestBed.configureTestingModule({
      imports: [EspacioVentaLayoutComponent],
      providers: [
        provideAnimationsAsync(),
        provideRouter([]),
        {
          provide: SesionActualService,
          useValue: {
            sesion: signal({
              usuario: { id: 1, nombre: 'Ana', apellido: 'Perez' },
              sucursal: { id: 1, nombre: 'Centro' },
              terminal: { id: 2, nombre: 'Caja 1' },
            }).asReadonly(),
            soloLectura: signal(false).asReadonly(),
            licencia: signal(null).asReadonly(),
          },
        },
        { provide: CajaService, useValue: { actual: vi.fn().mockReturnValue(of({ sesion: { id: 1 }, resumen: null, permisos: {} })) } },
        { provide: AccionesEspacioVentaService, useValue: acciones },
        { provide: AuthService, useValue: { bloquearSesion: vi.fn().mockReturnValue(of(undefined)) } },
        { provide: BloqueoSesionService, useValue: { activar: vi.fn() } },
        { provide: ToastService, useValue: { error: vi.fn() } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(EspacioVentaLayoutComponent);
    fixture.detectChanges();
    return { fixture, acciones };
  }

  it('muestra negocio, sucursal, terminal, cajero y estado de caja', async () => {
    const { fixture } = await crear();
    const texto = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(texto).toContain('Centro');
    expect(texto).toContain('Caja 1');
    expect(texto).toContain('Ana Perez');
    expect(texto).toContain('Caja abierta');
  });

  it('la barra de acciones solo expone acciones que funcionan hoy', async () => {
    const { fixture, acciones } = await crear();
    const botones = [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('nav[aria-label="Acciones de venta"] button')];

    expect(botones.map((boton) => boton.textContent?.trim())).toEqual([
      'Buscar producto',
      'Cobrar',
      'Cancelar linea',
      'Cancelar venta',
    ]);

    botones[0].click();
    botones[1].click();
    botones[2].click();
    botones[3].click();
    expect(acciones.buscar).toHaveBeenCalled();
    expect(acciones.cobrar).toHaveBeenCalled();
    expect(acciones.cancelarLinea).toHaveBeenCalled();
    expect(acciones.cancelarVenta).toHaveBeenCalled();
  });

  it('acomoda el icono arriba y la etiqueta debajo, centrados y sin partirse', async () => {
    const { fixture } = await crear();
    const etiquetas = [...(fixture.nativeElement as HTMLElement).querySelectorAll('nav[aria-label="Acciones de venta"] .mdc-button__label')];

    expect(etiquetas).toHaveLength(4);
    for (const etiqueta of etiquetas) {
      expect(etiqueta.querySelector('.espacio-venta__accion-icono')).not.toBeNull();
      expect(etiqueta.querySelector('.espacio-venta__accion-texto')).not.toBeNull();
    }
    const css = readFileSync('libs/ui/layout/src/styles/espacio-venta.scss', 'utf8');
    expect(css).toContain('.mdc-button__label');
    expect(css).toContain('flex-direction: column');
    expect(css).toContain('white-space: nowrap');
  });

  it('ofrece salir al panel administrativo sin destruir la venta en curso', async () => {
    const { fixture } = await crear();
    const enlace = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>('a[href="/nucleo"]');

    expect(enlace?.textContent).toContain('Panel');
  });
});
