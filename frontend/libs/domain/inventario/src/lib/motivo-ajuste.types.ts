/** Espejo de MotivoAjusteResource (D28). */
export interface MotivoAjuste {
  id: number;
  nombre: string;
  /** El motivo del kardex que deriva: ajuste o merma. */
  tipo: 'ajuste' | 'merma';
  activo: boolean;
}

export interface MotivosAjustePermisos {
  crear: boolean;
  editar: boolean;
  eliminar: boolean;
}

export interface MotivoAjustePayload {
  nombre: string;
  tipo: 'ajuste' | 'merma';
  /** Solo en edición: true reactiva un motivo inactivo; sin el campo, el estado no cambia. */
  activo?: boolean;
}
