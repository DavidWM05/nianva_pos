/** Espejo de DepartamentoResource. */
export interface Departamento {
  id: number;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
}

export interface DepartamentosPermisos {
  crear: boolean;
  editar: boolean;
  eliminar: boolean;
}

export interface DepartamentosPagina {
  data: Departamento[];
  total: number;
  /** Filtros efectivos que devuelve el backend, incluidos los que aplica por defecto. */
  filtrosAplicados?: Record<string, unknown>;
  permisos: DepartamentosPermisos;
}
