import type { SesionResource } from '@nianva/api-contrato';

/**
 * SesionResource del backend (GET /api/v1/sesion, API-09), generado desde
 * docs/api/openapi.json (API-08). `terminal` refleja la selección de la sesión y
 * `perfil_giro` resume el perfil elegido por el tenant y vale null hasta que elige.
 */
/** La paleta leída de una sesión importada se verifica contra el catálogo antes de aplicarla. */
/** D29: `minutos_inactividad` opcional como `plan` o `tpv`; sin él no hay aviso de inactividad. */
export type Sesion = Omit<SesionResource, 'plan' | 'limites' | 'paleta' | 'tpv' | 'minutos_inactividad'>
  & Partial<Pick<SesionResource, 'plan' | 'limites' | 'tpv' | 'minutos_inactividad'>> & { paleta?: string };
