import { TestBed } from '@angular/core/testing';
import { InicioService } from '@nianva/domain-nucleo';
import { SesionActualService } from '@nianva/domain-sesion';
import { CajaService } from '@nianva/domain-tpv';
import { of } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { proveedoresDePantalla } from '../../testing/proveedores-pantalla';
import { ConfiguracionFormComponent } from '../configuracion/configuracion-form/configuracion-form.component';
import { InicioComponent } from '../nucleo/pages/inicio/inicio.component';

describe('aviso de caducidad', () => {
  it('precarga y envía el valor editado del negocio', () => {
    TestBed.configureTestingModule({ imports: [ConfiguracionFormComponent], providers: proveedoresDePantalla() });
    const fixture = TestBed.createComponent(ConfiguracionFormComponent);
    fixture.componentRef.setInput('valorInicial', { moneda: '$', dias_aviso_caducidad: 90 });
    fixture.detectChanges();
    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('input[type=number]');
    expect(input?.value).toBe('90');
    const guardar = vi.fn();
    fixture.componentInstance.guardar.subscribe(guardar);
    if (!input) throw new Error('Falta el campo de días de aviso');
    input.value = '15';
    input.dispatchEvent(new Event('input'));
    fixture.componentInstance.onSubmit({ tasa_iva_default: '16.0000' });
    expect(guardar).toHaveBeenCalledWith(expect.objectContaining({ dias_aviso_caducidad: 15 }));
  });

  it.each([true, false])('muestra el enlace de lotes solo si puede ver inventario (%s)', (permitido) => {
    TestBed.configureTestingModule({
      imports: [InicioComponent],
      providers: [
        ...proveedoresDePantalla(),
        { provide: InicioService, useValue: { resumen: () => of({ lotes_por_caducar: 3, ranking_variantes: [], apartados_por_vencer: [] }) } },
        { provide: CajaService, useValue: { actual: () => of({ sesion: null, resumen: null }) } },
        { provide: SesionActualService, useValue: { sesion: () => ({}), visible: (permiso: string) => permitido && permiso === 'inventario.ver' } },
      ],
    });
    const fixture = TestBed.createComponent(InicioComponent);
    fixture.detectChanges();
    const enlace = (fixture.nativeElement as HTMLElement).querySelector('a[href*="filtro_por_caducar=1"]');
    if (permitido) expect(enlace?.textContent).toContain('Lotes por caducar');
    else expect(enlace).toBeNull();
  });
});
