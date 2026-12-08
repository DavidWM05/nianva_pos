import { SelectFiltroOpcion } from '@nianva/ui-forms';
import { EntidadBuscable } from '@nianva/ui-shared';

/**
 * D5: una unidad que se puede elegir para una variante. La abreviatura sirve para preseleccionar
 * la del perfil del negocio (la configuración pública la publica como `unidad_por_defecto`).
 */
export interface UnidadElegible {
  id: number;
  nombre: string;
  abreviatura?: string | null;
}

/** El buscador de unidades devuelve entidades genéricas; la abreviatura viene si la trae. */
export function aUnidadesElegibles(lista: readonly EntidadBuscable[]): UnidadElegible[] {
  return lista.map((unidad) => ({
    id: unidad.id,
    nombre: unidad.nombre,
    abreviatura: 'abreviatura' in unidad && typeof unidad.abreviatura === 'string' ? unidad.abreviatura : null,
  }));
}

export function idPorAbreviatura(unidades: readonly UnidadElegible[], abreviatura: string | null | undefined): number | null {
  if (!abreviatura) return null;

  return unidades.find((unidad) => unidad.abreviatura === abreviatura)?.id ?? null;
}

export function etiquetaUnidad(unidad: UnidadElegible): string {
  return unidad.abreviatura ? `${unidad.nombre} (${unidad.abreviatura})` : unidad.nombre;
}

/** Sin unidad, la variante se vende por pieza y no acepta decimales. */
export function opcionesUnidad(unidades: readonly UnidadElegible[]): SelectFiltroOpcion[] {
  return [
    { label: 'Sin unidad (pieza)', value: null },
    ...unidades.map((unidad) => ({ label: etiquetaUnidad(unidad), value: unidad.id })),
  ];
}

export const AYUDA_UNIDAD = 'Kilogramo, litro o metro aceptan cantidades con decimales.';
