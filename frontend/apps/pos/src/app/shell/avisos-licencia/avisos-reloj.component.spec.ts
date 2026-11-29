import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Sesion, SesionActualService } from '@nianva/domain-sesion';
import { expect, it } from 'vitest';

import { AvisosLicenciaComponent } from './avisos-licencia.component';

it('muestra cómo corregir el reloj en el aviso de solo lectura', () => {
  TestBed.configureTestingModule({ imports: [AvisosLicenciaComponent], providers: [provideRouter([])] });
  TestBed.inject(SesionActualService).establecer({
    licencia: {
      estado: 'activa', modo_operativo: 'solo_lectura', motivo: 'reloj_atrasado',
      gracia_hasta: null, soporte_hasta: null, prueba_hasta: null,
    },
  } as unknown as Sesion);
  const fixture = TestBed.createComponent(AvisosLicenciaComponent);
  fixture.detectChanges();
  const el: HTMLElement = fixture.nativeElement;
  expect(el.querySelector('ui-alert')?.textContent)
    .toContain('el reloj del equipo está atrasado; corrige la fecha y hora del sistema');
});

