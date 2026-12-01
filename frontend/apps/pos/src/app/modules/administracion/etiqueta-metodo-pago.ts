const ETIQUETAS_TIPO: Record<string, string> = {
  efectivo: 'Efectivo',
  tarjeta: 'Tarjeta',
  transferencia: 'Transferencia',
  digital: 'Digital',
  otro: 'Otro',
};

export function etiquetaMetodoPago(tipo: string): string {
  return ETIQUETAS_TIPO[tipo] ?? tipo;
}
