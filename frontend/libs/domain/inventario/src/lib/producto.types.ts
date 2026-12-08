/** Espejo de CategoriaController::index()/DepartamentoController::index(). */
export interface CatalogoSimple {
  id: number;
  nombre: string;
}

/** Espejo de ProveedorController::index()/store(). */
export interface ProveedorSimple {
  id: number;
  razon_social: string;
}

/** Espejo de ProductoVarianteResource. */
export interface StockPorSucursal {
  sucursal_id: number;
  sucursal_nombre: string | null;
  stock_actual: string;
  stock_minimo: string;
}

/** Valor de atributo de una variante, como lo publica ProductoVarianteResource (ARQ-07). */
export interface VarianteAtributo {
  atributo_id: number;
  atributo: string;
  valor_id: number;
  valor_nombre: string;
}

export interface ProductoVariante {
  precio_venta?: string | null;
  costo?: string | null;
  id: number;
  producto_id: number;
  codigo_barras: string | null;
  /** D21: PLU para las etiquetas de báscula. */
  plu?: string | null;
  /** D5: la unidad decide si acepta cantidades con decimales; null es pieza. */
  unidad_medida_id?: number | null;
  activo: boolean;
  /** ARQ-07: con los valores de atributo cargados (show()), el nombre armado y cada valor. */
  nombre?: string | null;
  atributos?: VarianteAtributo[];
  /** Solo presente cuando show() carga producto.variantes.stock. */
  stock?: StockPorSucursal[];
  /**
   * Solo presente en show() -- stock ya resuelto para la sucursal del
   * usuario actual (nunca null, 0 si no hay fila). Ver
   * VariantesDeProductoBuscadorService, que lo reexpone como
   * `stock_actual` en el EntidadBuscable que consume LineasProductoComponent.
   */
  stock_actual?: string;
}

export type TipoProducto = 'inventariable' | 'servicio';

/** Espejo de ProductoResource. */
export interface Producto {
  tipo?: TipoProducto;
  maneja_lotes?: boolean;
  dias_aviso_caducidad?: number | null;
  tasa_iva?: string | null;
  exento_iva?: boolean;
  id: number;
  nombre: string;
  descripcion: string | null;
  categoria?: CatalogoSimple | null;
  departamento?: CatalogoSimple | null;
  precio_compra: string;
  precio_venta: string;
  imagen_url: string | null;
  no_resurtible: boolean;
  sin_descuento: boolean;
  activo: boolean;
  /** Solo presente en la respuesta de index(). */
  stock_total?: string;
  /** Solo presente en la respuesta de show(). */
  variantes?: ProductoVariante[];
}

export interface ProductosPermisos {
  crear: boolean;
  editar: boolean;
  eliminar: boolean;
  /** Solo presente en la respuesta de show() -- gate del boton "Registrar compra". */
  compras_crear?: boolean;
}

export interface ProductosPagina {
  data: Producto[];
  total: number;
  /** Filtros efectivos que devuelve el backend, incluidos los que aplica por defecto. */
  filtrosAplicados?: Record<string, unknown>;
  permisos: ProductosPermisos;
}

/** Espejo de KardexController::porVariante(). */
export interface MovimientoKardex {
  lote_codigo?: string | null;
  id: number;
  tipo: 'entrada' | 'salida';
  cantidad: string;
  motivo: 'saldo_inicial' | 'venta' | 'compra' | 'devolucion' | 'merma' | 'ajuste' | 'apartado' | 'conteo' | 'traspaso';
  /** D28: el nombre del motivo de ajuste al momento del movimiento manual. */
  motivo_detalle?: string | null;
  sucursal_nombre: string | null;
  usuario_nombre: string | null;
  stock_despues: string;
  fecha: string;
}
