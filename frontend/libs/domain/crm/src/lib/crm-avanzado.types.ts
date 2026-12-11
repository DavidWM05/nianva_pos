/**
 * Espejo de CrmAvanzadoController (backend/app/Modules/CrmAvanzado) --
 * modulo de extension del CRM (interacciones + loyalty), no el Cliente
 * base (ver cliente.types.ts). Vive en @nianva/domain-crm, junto al CRM base, porque hoy no
 * hay pantallas propias para este modulo, solo tabs dentro de
 * ClienteDetalleComponent (ver el reporte, seccion "Detalle de Cliente").
 */
export type TipoLoyaltyTransaccion = 'ganados' | 'canjeados' | 'vencidos' | 'ajuste';

/** Fila cruda de LoyaltyTransaccion -- CrmAvanzadoController::loyalty() la devuelve sin pasar por un Resource. */
export interface LoyaltyTransaccion {
  id: number;
  cliente_id: number;
  tipo: TipoLoyaltyTransaccion;
  puntos: number;
  referencia_tabla: string | null;
  referencia_id: number | null;
  expira_en: string | null;
  created_at: string;
}

export interface LoyaltyResumen {
  cliente: { id: number; nombre: string };
  puntos_loyalty: number;
  puntos_acumulados: number;
  historial: LoyaltyTransaccion[];
}

export interface AjustarPuntosPayload {
  puntos: number;
  motivo: string;
}

export type SegmentoCliente = 'nuevo' | 'frecuente' | 'vip' | 'inactivo';

export interface ReporteCrmLoyalty {
  puntos_ganados_total: number;
  puntos_canjeados_total: number;
  puntos_vencidos_total: number;
  saldo_actual_total: number;
}

/** CrmAvanzadoController::reporte() -- segmento calculado al vuelo, sin depender de Cliente.segmento (nunca se recalcula hoy). */
export interface ReporteCrm {
  clientes_por_segmento: Record<SegmentoCliente, number>;
  loyalty: ReporteCrmLoyalty;
}
