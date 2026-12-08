import type { ConfiguracionSeguridadResource, ConfiguracionTenantResource } from '@nianva/api-contrato';

/** Espejo de ConfiguracionTenantResource del backend (backend/app/Modules/Configuracion). */
export type FrecuenciaBackup = 'diario' | 'semanal' | 'mensual';

export type PaletaTenant = ConfiguracionTenantResource['paleta'];

export interface ConfiguracionTenant {
  dias_aviso_caducidad?: number;
  paleta?: PaletaTenant;
  cupon_combinable_con_promociones?: boolean;
  tasa_iva_default?: string;
  moneda: string;
  margen_descuento_supervisor?: string;
  /** D18: porcentaje sobre el precio sin IVA para el precio sugerido; null = apagado. */
  margen_objetivo?: string | null;
  /** D20: etiquetas de báscula; apagado por defecto. */
  peso_variable_activo?: boolean;
  peso_variable_prefijo_desde?: number;
  peso_variable_prefijo_hasta?: number;
  peso_variable_digitos_plu?: 4 | 5;
  peso_variable_valor?: 'peso' | 'importe';
  /** D25: el cajero cierra sin ver el esperado; lo ve quien tenga caja.ver_esperado. */
  cierre_ciego?: boolean;
  umbral_descuadre_supervisor?: string;
  mensaje_ticket: string | null;
  /** Solo texto (URL) por ahora -- sin subida de archivo, ver el reporte. */
  logo_url: string | null;
  mostrar_rfc: boolean;
  mostrar_telefono: boolean;
  mostrar_correo: boolean;
  backup_auto: boolean;
  backup_frecuencia: FrecuenciaBackup;
  backup_ultimo: string | null;
  /** Si esta activo, ProductoVarianteController genera el codigo de barras de una variante nueva -- ver VarianteFormComponent. */
  codigo_barras_automatico: boolean;
}

export type ConfiguracionTenantFormPayload = Omit<
  ConfiguracionTenant,
  'backup_ultimo' | 'tasa_iva_default' | 'margen_descuento_supervisor' | 'umbral_descuadre_supervisor' | 'margen_objetivo' | 'peso_variable_digitos_plu'
> & {
  margen_objetivo?: number | null;
  /** D20: el contrato de escritura lo tipa como texto (regla in:4,5). */
  peso_variable_digitos_plu?: '4' | '5';
  tasa_iva_default?: number;
  margen_descuento_supervisor?: number;
  umbral_descuadre_supervisor?: number;
};

/**
 * Espejo de ConfiguracionSeguridadController::show()/update() -- dias de
 * "recordar este dispositivo" por tenant. Vive en el tab Empresa de esta
 * pantalla (antes en el perfil de Preferencias, ver el reporte): es
 * politica de toda la empresa, no algo personal del usuario.
 * Sale del contrato: minutos_inactividad es obligatorio (5-480), como en el backend.
 */
export type ConfiguracionSeguridad = ConfiguracionSeguridadResource;

/** Espejo de LicenciaLocalResource. */
export type LicenciaEstado = 'activa' | 'vencida' | 'revocada' | 'prueba';
export type LicenciaTipo = 'saas' | 'pago_unico' | 'anual' | 'demo';

export interface LicenciaLocal {
  estado: LicenciaEstado;
  tipo: LicenciaTipo;
  fecha_expiracion: string | null;
  ultima_validacion: string | null;
  dias_desde_ultima_validacion: number | null;
  /**
   * Heurística del backend (ver el docblock de LicenciaLocalResource): no
   * hay un campo propio de "último intento" -- se infiere comparando
   * ultima_validacion contra el intervalo de revalidación esperado.
   */
  en_periodo_gracia: boolean;
}
