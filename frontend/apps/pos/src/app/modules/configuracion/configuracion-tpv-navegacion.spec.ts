import { TestBed } from '@angular/core/testing';
import { SesionActualService, type Sesion } from '@nianva/domain-sesion';
import { expect, it } from 'vitest';

import { NUCLEO_NAV_GROUPS } from '../modules.config';

it('oculta la entrada del configurador cuando el plan no concede tpv', () => {
  const sesion = TestBed.inject(SesionActualService);
  const entrada = NUCLEO_NAV_GROUPS.flatMap(({ items }) => items)
    .find(({ key }) => key === 'configuracion-tpv');
  expect(entrada).toBeDefined();
  const visible = () => entrada !== undefined
    && sesion.visible(entrada.permiso, entrada.modulo, entrada.concesion, entrada.admiteSesionCentral);

  sesion.establecer({ permisos: ['configuracion.ver'], modulos_activos: [], plan: { features: ['tpv'] } } as unknown as Sesion);
  expect(visible()).toBe(true);
  sesion.establecer({ permisos: ['configuracion.ver'], modulos_activos: [], plan: { features: [] } } as unknown as Sesion);
  expect(visible()).toBe(false);
});
