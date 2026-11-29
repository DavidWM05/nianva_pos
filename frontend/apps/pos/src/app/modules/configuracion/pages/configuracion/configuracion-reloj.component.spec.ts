import { TestBed } from '@angular/core/testing';
import { ConfiguracionService } from '@nianva/domain-configuracion';
import { Sesion, SesionActualService } from '@nianva/domain-sesion';
import { of, throwError } from 'rxjs';
import { expect, it } from 'vitest';

import { proveedoresDePantalla } from '../../../../testing/proveedores-pantalla';
import { ConfiguracionComponent } from './configuracion.component';

it('muestra cómo corregir el reloj en la pestaña Licencia', async () => {
  const sinPermiso = () => throwError(() => ({ status: 403 }));
  await TestBed.configureTestingModule({
    imports: [ConfiguracionComponent],
    providers: [
      ...proveedoresDePantalla(),
      {
        provide: ConfiguracionService,
        useValue: {
          obtener: sinPermiso,
          obtenerSeguridad: sinPermiso,
          obtenerLicencia: () => of({
            tipo: 'anual', estado: 'activa', modo_operativo: 'solo_lectura', motivo: 'reloj_atrasado',
            fecha_expiracion: '2027-01-30', ultima_validacion: '2026-11-28T12:00:00Z',
            en_periodo_gracia: false, dias_desde_ultima_validacion: 0,
          }),
        },
      },
    ],
  }).compileComponents();
  TestBed.inject(SesionActualService).establecer({
    permisos: ['licencia.activar'],
    licencia: {
      estado: 'activa', modo_operativo: 'solo_lectura', motivo: 'reloj_atrasado',
      gracia_hasta: null, soporte_hasta: null, prueba_hasta: null,
    },
  } as unknown as Sesion);
  const fixture = TestBed.createComponent(ConfiguracionComponent);
  fixture.detectChanges();
  const el: HTMLElement = fixture.nativeElement;
  expect(el.textContent).toContain('El reloj del equipo está atrasado; corrige la fecha y hora del sistema');
});

