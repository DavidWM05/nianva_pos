import type { RespuestaDe } from '@nianva/api-contrato';

type InicioContrato = RespuestaDe<'/inicio/resumen', 'get'>['data'];

/** Resumen de la pantalla de inicio, tal como lo publica el contrato (ARQ-12b). */
export type InicioResumen = Pick<InicioContrato, 'ventas_hoy' | 'apartados_por_vencer'>;

export type VentasHoyResumen = InicioResumen['ventas_hoy'];

export type ApartadoPorVencer = InicioResumen['apartados_por_vencer'][number];

export interface VarianteRankingInicio {
  variante_id: number;
  producto_nombre: string | null;
  variante_nombre: string | null;
  cantidad_base: string;
}

export interface RankingInicio {
  unidad: InicioContrato['ranking_variantes'][number]['unidad'];
  variantes: VarianteRankingInicio[];
}

export type InicioResumenMetricas = Omit<InicioContrato, 'ranking_variantes' | 'comparaciones' | 'lotes_por_caducar'> & {
  lotes_por_caducar?: number;
  ranking_variantes: RankingInicio[];
  /** UI-22 (UI19-I4): opcional para que la pantalla tolere un servidor sin comparaciones. */
  comparaciones?: ComparacionesInicio;
};

/** UI-22: comparaciones del resumen; la variación llega como texto decimal o null con base 0. */
export type ComparacionesInicio = InicioContrato['comparaciones'];

export type PeriodoSerieInicio = '7d' | '30d' | '12m';

/** UI-22 (UI19-I4): serie de ventas por día (7 y 30 días) o por mes (12 meses). */
export type SerieInicio = RespuestaDe<'/inicio/serie', 'get'>['data'];
