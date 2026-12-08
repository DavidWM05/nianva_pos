import { TestBed } from '@angular/core/testing';
import { ConfiguracionService } from '@nianva/domain-configuracion';
import { Sesion, SesionActualService, Usuario } from '@nianva/domain-sesion';
import proJson from '@nianva/domain-sesion/fixtures/pro.json';
import { of, throwError } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { AuthStateService } from '../../../auth/auth-state.service';
import { AuthService } from '../../../auth/auth.service';
import { ParametrosPrecioService } from './parametros-precio.service';

// D4: los parámetros del precio sugerido dependen de la sesión actual. Sin sesión (la pantalla de
// login) no se pide la configuración; al iniciar sesión se pide y al cambiar de usuario, de tenant o
// de perfil se vuelve a pedir, para no quedarse con datos de otra cuenta. Mientras el usuario deba
// configurar su 2FA, la API responde 423: tampoco se pide.

function sesion(usuario: Partial<Sesion['usuario']> = {}, perfil = 'abarrotes'): Sesion {
  return {
    ...proJson.data,
    usuario: { ...proJson.data.usuario, ...usuario },
    perfil_giro: { clave: perfil, nombre: perfil },
    tpv: proJson.data.tpv as Sesion['tpv'],
    licencia: proJson.data.licencia as Sesion['licencia'],
  };
}

function crear(publica = vi.fn<(inventario?: boolean) => unknown>(() => of({ codigo_barras_automatico: false, margen_objetivo: '35.00', tasa_iva_default: '16.0000' }))) {
  TestBed.configureTestingModule({ providers: [{ provide: ConfiguracionService, useValue: { publica } }, { provide: AuthService, useValue: {} }] });
  const auth = TestBed.inject(AuthStateService);
  const actual = TestBed.inject(SesionActualService);
  // Como en el login: primero el usuario y después la sesión que carga CargaSesionService.
  const sesiones = {
    establecer: (nueva: Sesion) => {
      auth.setUsuario(nueva.usuario as Usuario);
      actual.establecer(nueva);
    },
    limpiar: () => auth.clear(),
  };
  const servicio = TestBed.inject(ParametrosPrecioService);
  const leer = () => {
    TestBed.tick();

    return servicio.parametros();
  };

  return { publica, sesiones, auth, leer };
}

describe('ParametrosPrecioService', () => {
  it('sin sesión no pide la configuración y deja el precio sugerido apagado', () => {
    const { publica, leer } = crear();

    expect(leer()).toEqual({ margen: null, tasaIva: '16.0000' });
    expect(publica).not.toHaveBeenCalled();
  });

  it('al iniciar sesión pide la configuración con los datos de inventario', () => {
    const { publica, sesiones, leer } = crear();
    leer();

    sesiones.establecer(sesion());

    expect(leer().margen).toBe('35.00');
    expect(publica).toHaveBeenCalledTimes(1);
    expect(publica).toHaveBeenCalledWith(true);
  });

  it('al cambiar de usuario, de tenant o de perfil vuelve a pedirla', () => {
    const publica = vi.fn()
      .mockReturnValueOnce(of({ codigo_barras_automatico: false, margen_objetivo: '35.00' }))
      .mockReturnValueOnce(of({ codigo_barras_automatico: false, margen_objetivo: '20.00' }))
      .mockReturnValueOnce(of({ codigo_barras_automatico: false, margen_objetivo: '15.00' }))
      .mockReturnValueOnce(of({ codigo_barras_automatico: false, margen_objetivo: '10.00' }));
    const { sesiones, leer } = crear(publica);

    sesiones.establecer(sesion());
    expect(leer().margen).toBe('35.00');

    sesiones.establecer(sesion({ id: 102 }));
    expect(leer().margen).toBe('20.00');

    sesiones.establecer(sesion({ id: 102 }, 'carniceria'));
    expect(leer().margen).toBe('15.00');

    sesiones.establecer(sesion({ id: 102, tenant_id: 202 }, 'carniceria'));
    expect(leer().margen).toBe('10.00');
    expect(publica).toHaveBeenCalledTimes(4);
  });

  it('la misma sesión recargada no repite la petición', () => {
    const { publica, sesiones, leer } = crear();

    sesiones.establecer(sesion());
    leer();
    sesiones.establecer(sesion());
    leer();

    expect(publica).toHaveBeenCalledTimes(1);
  });

  it('al cerrar sesión vuelve al precio sugerido apagado sin pedir nada', () => {
    const { publica, sesiones, leer } = crear();
    sesiones.establecer(sesion());
    expect(leer().margen).toBe('35.00');

    sesiones.limpiar();

    expect(leer()).toEqual({ margen: null, tasaIva: '16.0000' });
    expect(publica).toHaveBeenCalledTimes(1);
  });

  it('si la lectura falla, queda apagado y la siguiente sesión vuelve a intentarlo', () => {
    const publica = vi.fn()
      .mockReturnValueOnce(throwError(() => new Error('401')))
      .mockReturnValueOnce(of({ codigo_barras_automatico: false, margen_objetivo: '35.00' }));
    const { sesiones, leer } = crear(publica);

    sesiones.establecer(sesion());
    expect(leer().margen).toBeNull();

    sesiones.establecer(sesion({ id: 102 }));
    expect(leer().margen).toBe('35.00');
  });

  it('mientras el usuario deba configurar su 2FA no la pide; al confirmarlo, sí', () => {
    const { publica, sesiones, auth, leer } = crear();
    const pendiente = sesion({ requiere_dos_factor: true, dos_factor_confirmado: false });

    sesiones.establecer(pendiente);
    expect(leer().margen).toBeNull();
    expect(publica).not.toHaveBeenCalled();

    auth.setUsuario({ ...pendiente.usuario, dos_factor_confirmado: true } as Usuario);
    expect(leer().margen).toBe('35.00');
    expect(publica).toHaveBeenCalledTimes(1);
  });
});
