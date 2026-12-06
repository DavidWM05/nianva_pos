/**
 * Espejo de ClienteResource del backend
 * (backend/app/Modules/Crm/Http/Resources/ClienteResource.php).
 */
export interface Cliente {
  /** DAT-08 (D-2): ulid; es el que va en la ruta /clientes/:id y en la API. */
  id: string;
  nombre: string;
  documento_fiscal: string | null;
  telefono: string | null;
  correo: string | null;
  direccion: string | null;
  activo: boolean;
  /** "Publico General" -- ver ClienteController::rechazarSiEsSistema(). No editable/desactivable. */
  es_sistema: boolean;
  fecha_registro: string;
  limite_credito?: string | null;
  dias_credito?: number | null;
}

export interface ClientesPermisos {
  crear: boolean;
  editar: boolean;
  eliminar: boolean;
}

export interface ClientesPagina {
  data: Cliente[];
  total: number;
  /** Filtros efectivos que devuelve el backend, incluidos los que aplica por defecto. */
  filtrosAplicados?: Record<string, unknown>;
  permisos: ClientesPermisos;
}

/** Espejo de VentaController::porCliente() (backend/app/Modules/Tpv). */
export interface VentaResumen {
  /** DAT-08: ulid de la venta. */
  id: string;
  folio: string | null;
  fecha: string;
  total: string;
  estado: 'completada' | 'anulada';
  es_venta_sombra: boolean;
}
