import { VentaItemPayload } from '@nianva/domain-tpv';

export interface LineaProductoEnCarrito {
  presentacion_id?: number;
  variante_id: number;
  cantidad: number;
  etiqueta: string;
  /**
   * Snapshot del stock disponible al momento de agregar la linea (ver
   * agregarLinea()) -- mismo criterio que "cantidadMaxima" en
   * DevolucionFormComponent: se congela en ese instante, no se revalida
   * contra el servidor en cada tecleo. undefined si el backend no lo
   * reporto (no deberia pasar hoy, pero el campo es opcional en
   * EntidadBuscable) -- en ese caso no se clamea, es UX optimista, el
   * backend sigue siendo la fuente de verdad real al someter.
   */
  stockDisponible?: number;
  /** Se llenan tras cotizar() -- undefined mientras la cotizacion esta en curso. */
  mayoreo_desde?: string | null;
  precio_unitario?: string | number;
  descuento_aplicado?: string | number;
  subtotal?: string | number;
}

export interface LineasProductoCambio {
  items: VentaItemPayload[];
  subtotal: number;
}
