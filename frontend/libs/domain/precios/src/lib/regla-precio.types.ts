import type { ReglaPrecioResource } from '@nianva/api-contrato';

export type TipoReglaPrecio = 'porcentaje' | 'monto_fijo' | 'nxm' | 'bundle';
export type AplicaA = 'todo' | 'categoria' | 'producto' | 'variante';

/** Espejo de ReglaPrecioResource. */
export interface ReglaPrecio {
  prioridad?: number;
  combinable?: boolean;
  id: number;
  nombre: string;
  tipo: TipoReglaPrecio;
  porcentaje: ReglaPrecioResource['porcentaje'];
  monto: ReglaPrecioResource['monto'];
  cantidad_compra: string | null;
  cantidad_paga: string | null;
  precio_bundle: string | null;
  aplica_a: AplicaA;
  categoria?: { id: number; nombre: string } | null;
  producto?: { id: number; nombre: string } | null;
  variante?: {
    id: number;
    nombre: string | null;
    producto_nombre: string | null;
  } | null;
  fecha_inicio: string | null;
  fecha_fin: string | null;
  activo: boolean;
}

export interface ReglasPrecioPermisos {
  crear: boolean;
  editar: boolean;
  eliminar: boolean;
}

export interface ReglasPrecioPagina {
  data: ReglaPrecio[];
  total: number;
  /** Filtros efectivos que devuelve el backend, incluidos los que aplica por defecto. */
  filtrosAplicados?: Record<string, unknown>;
  permisos: ReglasPrecioPermisos;
}
