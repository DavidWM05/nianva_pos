export interface VarianteCapturable {
  id: number;
  codigo?: string | null;
}

export interface LineaCapturada {
  variante_id: number;
  contado: number;
  lote_id?: string;
  lote_codigo?: string;
  fecha_caducidad?: string;
}

export function varianteEscaneada<T extends VarianteCapturable>(
  codigo: string,
  variantes: readonly T[],
): T | null {
  const exacto = codigo.trim();
  return exacto ? variantes.find((variante) => variante.codigo === exacto) ?? null : null;
}

export function lineaCapturada(
  variante: number,
  cantidad: string,
  manejaLotes: boolean,
  lote: { id?: string; codigo?: string; caducidad?: string },
): LineaCapturada | null {
  const decimal = cantidad.trim();
  if (!/^\d{1,11}(?:\.\d{1,3})?$/.test(decimal)) return null;
  const linea = { variante_id: variante, contado: Number(decimal) };
  if (!manejaLotes) return linea;
  if (lote.id) return { ...linea, lote_id: lote.id };
  const codigo = lote.codigo?.trim();
  if (!codigo && !lote.caducidad) return null;

  return { ...linea, ...(codigo && { lote_codigo: codigo }), ...(lote.caducidad && { fecha_caducidad: lote.caducidad }) };
}
