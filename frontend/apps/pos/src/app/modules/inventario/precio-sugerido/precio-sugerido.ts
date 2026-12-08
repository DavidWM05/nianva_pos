/**
 * D19: precio sugerido para un margen objetivo, en una sola función pura que comparten el
 * formulario de variante, la compra y el alta rápida.
 *
 * El margen va sobre el precio de venta sin IVA, igual que `margen_porcentaje` de Métricas
 * (utilidad / ingreso sin IVA): precio_sin_iva = costo / (1 − margen), y después se suma el IVA.
 * El costo se toma como se captura hoy. Todo se calcula en centavos y se redondea al centavo.
 */

export interface EntradaPrecioSugerido {
  /** Costo unitario capturado; null = sin costo. */
  costo: number | null;
  /** Precio de venta con IVA capturado; null = sin precio. */
  precio: number | null;
  /** Margen objetivo del negocio en porcentaje ("35.00"); null o vacío = apagado. */
  margen: string | null;
  /** Tasa de IVA en porcentaje ("16.0000"). */
  tasaIva: string;
  exento: boolean;
}

export interface PrecioSugerido {
  /** Precio con IVA para el margen objetivo, con dos decimales; null si no aplica. */
  sugerido: string | null;
  /** El precio capturado, sin IVA, queda por debajo del costo. No bloquea. */
  bajoCosto: boolean;
}

/** Lo que una variante hereda del producto o el precio vigente de la variante, para el aviso. */
export interface ReferenciaPrecio {
  precio_venta?: string | null;
  precio_compra?: string | null;
  tasa_iva?: string | null;
  exento_iva?: boolean;
}

/** Un importe del contrato ("12.50") como número; vacío = sin dato. */
export function importeDe(valor: string | null | undefined): number | null {
  return valor === null || valor === undefined || valor === '' ? null : Number(valor);
}

const MILLON = 1_000_000;

export function precioSugerido({ costo, precio, margen, tasaIva, exento }: EntradaPrecioSugerido): PrecioSugerido {
  const ivaMillonesimas = exento ? 0 : Math.round(Number(tasaIva) * 10_000);
  const costoCentavos = costo === null ? null : Math.round(costo * 100);
  const margenBasico = margen === null || margen.trim() === '' ? null : Math.round(Number(margen) * 100);

  let sugerido: string | null = null;
  if (costoCentavos !== null && margenBasico !== null && margenBasico < 10_000) {
    const sinIva = Math.round((costoCentavos * 10_000) / (10_000 - margenBasico));
    sugerido = (Math.round((sinIva * (MILLON + ivaMillonesimas)) / MILLON) / 100).toFixed(2);
  }

  const bajoCosto = costoCentavos !== null && precio !== null
    && Math.round((Math.round(precio * 100) * MILLON) / (MILLON + ivaMillonesimas)) < costoCentavos;

  return { sugerido, bajoCosto };
}
