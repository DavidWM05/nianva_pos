import { Injectable, computed, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ConfiguracionService } from '@nianva/domain-configuracion';
import { SesionActualService } from '@nianva/domain-sesion';
import { catchError, map, of, switchMap } from 'rxjs';

import { AuthStateService } from '../../../auth/auth-state.service';

export interface ParametrosPrecio {
  margen: string | null;
  tasaIva: string;
  /** D5: abreviatura de la unidad con que nace una variante (la del perfil, o pieza). */
  unidadPorDefecto?: string;
}

const SIN_MARGEN: ParametrosPrecio = { margen: null, tasaIva: '16.0000' };

/**
 * D18: margen objetivo e IVA del negocio, leídos de la configuración pública de la sesión actual
 * (inventario no tiene configuracion.editar). Si falla, el precio sugerido queda apagado.
 */
@Injectable({ providedIn: 'root' })
export class ParametrosPrecioService {
  private readonly configuracion = inject(ConfiguracionService);
  private readonly sesion = inject(SesionActualService).sesion;
  private readonly auth = inject(AuthStateService);

  /**
   * Depende de la sesión actual: sin sesión (la pantalla de login) no se pide nada, y al cambiar
   * de usuario, de tenant o de perfil se vuelve a pedir, para no quedarse con datos de otra cuenta.
   * Mientras el usuario deba configurar su 2FA la API responde 423, así que tampoco se pide.
   */
  private readonly cuenta = computed(() => {
    const sesion = this.sesion();
    const usuario = this.auth.usuario();
    if (sesion === null || usuario === null || this.auth.requiereConfigurarDosFactor()) return null;

    return `${usuario.id}|${sesion.usuario.tenant_id ?? ''}|${sesion.perfil_giro?.clave ?? ''}`;
  });

  readonly parametros = toSignal(
    toObservable(this.cuenta).pipe(
      switchMap((cuenta) => (cuenta === null ? of(SIN_MARGEN) : this.configuracion.publica(true).pipe(
        map((datos): ParametrosPrecio => ({
          margen: datos.margen_objetivo ?? null,
          tasaIva: datos.tasa_iva_default ?? SIN_MARGEN.tasaIva,
          unidadPorDefecto: datos.unidad_por_defecto,
        })),
        catchError(() => of(SIN_MARGEN)),
      ))),
    ),
    { initialValue: SIN_MARGEN },
  );
}
