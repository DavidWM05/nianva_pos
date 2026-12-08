import type { Producto, ProductoVariante } from '@nianva/domain-inventario';
import type { EtiquetaInventario } from '@nianva/ui-print';

export type LineaEtiquetaProducto = EtiquetaInventario & { productoId?: number; varianteId: number; presentacionId?: number };

type ProductoEtiqueta = Pick<Producto, 'nombre' | 'precio_venta' | 'categoria'> & { id?: number };
type VarianteEtiqueta = Pick<ProductoVariante, 'id' | 'nombre' | 'codigo_barras' | 'precio_venta'>;

export function etiquetasDeCompra(producto: ProductoEtiqueta, variante: VarianteEtiqueta, cantidad: number): LineaEtiquetaProducto {
  return {
    productoId: producto.id,
    varianteId: variante.id,
    nombre: variante.nombre ? producto.nombre + ' · ' + variante.nombre : producto.nombre,
    codigo: variante.codigo_barras,
    cantidad: Math.floor(cantidad),
    precio: variante.precio_venta ?? producto.precio_venta,
    categoria: producto.categoria?.nombre ?? null,
  };
}
