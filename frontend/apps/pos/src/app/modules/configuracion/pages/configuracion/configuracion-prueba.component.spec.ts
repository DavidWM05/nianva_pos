import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ConfiguracionService } from '@nianva/domain-configuracion';
import { Sesion, SesionActualService } from '@nianva/domain-sesion';
import { throwError } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ConfiguracionComponent } from './configuracion.component';

describe('ConfiguracionComponent durante el periodo de prueba', () => {
  async function montar(vencida: boolean): Promise<HTMLElement> {
    const error404 = () => throwError(() => ({ status: 404 }));
    await TestBed.configureTestingModule({
      imports: [ConfiguracionComponent],
      providers: [
        ...proveedoresDePantalla(),
        { provide: ConfiguracionService, useValue: { obtener: error404, obtenerSeguridad: error404, obtenerLicencia: error404 } },
      ],
    }).compileComponents();
    TestBed.inject(Router).resetConfig([{ path: 'configuracion', component: ConfiguracionComponent }]);
    TestBed.inject(SesionActualService).establecer({
      permisos: ['licencia.activar'],
      licencia: {
        estado: 'sin_licencia', modo_operativo: vencida ? 'solo_lectura' : 'operativa',
        motivo: vencida ? 'prueba_vencida' : null, gracia_hasta: null, soporte_hasta: null,
        prueba_hasta: '2026-12-13T12:00:00Z',
      },
    } as unknown as Sesion);
    const fixture = TestBed.createComponent(ConfiguracionComponent);
    fixture.detectChanges();

    return fixture.nativeElement;
  }

  it.each([false, true])('muestra la fecha de cierre con prueba vencida=%s', async (vencida) => {
    const el = await montar(vencida);
    expect(el.textContent).toContain('Fin del periodo de prueba');
    expect(el.textContent).toContain('2026');
    if (vencida) {
      expect(el.textContent).toContain('El periodo de prueba terminó. Puedes consultar y exportar; activa la licencia para volver a guardar cambios.');
      const codigo = el.querySelector<HTMLInputElement>('input[name="codigo"]');
      expect(codigo?.disabled).toBe(false);
    }
  });
});

