/** Valores que acepta un filtro de seleccion (estado, tipo, alcance...). */
export interface OpcionFiltro {
  label: string;
  value: string;
}

/** Texto que muestra la barra para un filtro ya aplicado. */
export interface FiltroAplicado {
  etiqueta: string;
  valor: string;
  /** Clave del query param que permite quitar el filtro; sin clave el chip no lleva botón. */
  clave?: string;
}

/** Opcion del selector de orden: el campo viaja como `sort_field` y la direccion como `sort_order`. */
export interface OpcionOrden {
  label: string;
  campo: string;
  direccion: 'asc' | 'desc';
}
