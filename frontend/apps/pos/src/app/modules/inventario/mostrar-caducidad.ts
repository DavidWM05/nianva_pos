import { fechaSolo } from '@nianva/ui-format';

export function mostrarCaducidad(lote: { fecha_caducidad: string | null; caducidad_precision: string | null }): string {
  const { fecha_caducidad: fecha, caducidad_precision: precision } = lote;
  if (fecha === null) return 'Sin caducidad';

  return precision === 'mes' ? fecha.slice(5, 7) + '/' + fecha.slice(0, 4) : (fechaSolo(fecha) ?? 'Sin caducidad');
}

export function estadoCaducidad(estado?: string): string {
  if (estado === 'caducado') return 'Caducado';
  if (estado === 'por_caducar') return 'Por caducar';
  return 'Vigente';
}
