import type { EncabezadoImpreso, Impreso } from './impreso.types';

interface FotoEfectivo {
  encabezado: EncabezadoImpreso;
  tipo: 'retiro' | 'deposito';
  monto: string;
  motivo: string;
  estado: 'activo' | 'anulado';
}

export function impresoDeEfectivo(foto: FotoEfectivo): Impreso {
  return {
    titulo: foto.tipo === 'retiro' ? 'Comprobante de retiro' : 'Comprobante de depósito',
    encabezado: foto.encabezado,
    datos: [
      { etiqueta: 'Motivo', valor: foto.motivo },
      ...(foto.estado === 'anulado' ? [{ etiqueta: 'Estado', valor: 'Anulado' }] : []),
    ],
    tabla: null,
    totales: [{ etiqueta: 'Importe', importe: foto.monto, destacado: true }],
    pagos: [],
    firmas: [{ etiqueta: 'Entrega', nombre: null }, { etiqueta: 'Recibe', nombre: null }],
    pie: null,
  };
}
