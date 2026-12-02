/** Espejo de UnidadMedidaResource del backend (backend/app/Modules/UnidadesMedida). */
export type TipoUnidadMedida = 'entero' | 'fraccionario';

export interface UnidadMedida {
  id: number;
  nombre: string;
  abreviatura: string;
  tipo: TipoUnidadMedida;
  activo: boolean;
  created_at: string;
  updated_at: string;
}

/** Pagina del listado administrable (UnidadMedidaController::index() ya pagina). */
export interface UnidadesMedidaPagina {
  data: UnidadMedida[];
  total: number;
  /** Filtros efectivos que devuelve el backend, incluidos los que aplica por defecto. */
  filtrosAplicados?: Record<string, unknown>;
  permisos?: Record<string, boolean>;
}
