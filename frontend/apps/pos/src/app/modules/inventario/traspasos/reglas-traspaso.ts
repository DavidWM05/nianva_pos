import type { RecibirTraspasoRequest } from '@nianva/api-contrato';
import { aMilesimas, multiplicarDinero, sumarDinero } from '@nianva/ui-format';

/**
 * C4: reglas de la pantalla del traspaso, sin Angular para probarlas solas.
 *
 * Quién recibe o cancela repite lo que el servidor ya exige (D9): recibe la sucursal destino y
 * cancela la de origen, o cualquiera con `sucursales.todas`. Aquí solo decide qué botones se ven.
 * El faltante es una vista previa mientras se captura; el que vale es el que publica el servidor.
 */

export interface TraspasoParaAcciones {
  estado: string;
  sucursal_origen_id: number;
  sucursal_destino_id: number;
}

export interface UsuarioParaAcciones {
  sucursal: number | null;
  permisos: readonly string[];
}

export function acciones(traspaso: TraspasoParaAcciones, usuario: UsuarioParaAcciones): { recibir: boolean; cancelar: boolean } {
  if (traspaso.estado !== 'en_transito') {
    return { recibir: false, cancelar: false };
  }
  const todas = usuario.permisos.includes('sucursales.todas');

  return {
    recibir: usuario.permisos.includes('inventario.recibir_traspaso') && (todas || usuario.sucursal === traspaso.sucursal_destino_id),
    cancelar: usuario.permisos.includes('inventario.traspasar') && (todas || usuario.sucursal === traspaso.sucursal_origen_id),
  };
}

export interface LineaEnviada {
  variante_id: number;
  producto_nombre: string;
  variante_nombre: string | null;
  cantidad_enviada: string;
  costo_unitario: string;
}

export interface LineaRecepcion {
  variante_id: number;
  etiqueta: string;
  enviada: number;
  recibida: number;
  costo: string;
}

/** Propone lo enviado como recibido: quien recibe solo corrige las líneas con diferencia. */
export function lineasDeRecepcion(lineas: readonly LineaEnviada[]): LineaRecepcion[] {
  return lineas.map((linea) => {
    const enviada = aMilesimas(linea.cantidad_enviada) / 1000;

    return {
      variante_id: linea.variante_id,
      etiqueta: linea.variante_nombre ? `${linea.producto_nombre} (${linea.variante_nombre})` : linea.producto_nombre,
      enviada,
      recibida: enviada,
      costo: linea.costo_unitario,
    };
  });
}

export function faltanteDe(linea: LineaRecepcion): { cantidad: number; valor: string } {
  const milesimas = Math.max(0, aMilesimas(linea.enviada.toFixed(3)) - aMilesimas(linea.recibida.toFixed(3)));

  return { cantidad: milesimas / 1000, valor: multiplicarDinero(linea.costo, (milesimas / 1000).toFixed(3)) };
}

export function resumenFaltante(lineas: readonly LineaRecepcion[]): { lineas: number; cantidad: number; valor: string } {
  const faltantes = lineas.map(faltanteDe).filter(({ cantidad }) => cantidad > 0);
  const milesimas = faltantes.reduce((suma, { cantidad }) => suma + aMilesimas(cantidad.toFixed(3)), 0);

  return { lineas: faltantes.length, cantidad: milesimas / 1000, valor: sumarDinero('0', ...faltantes.map(({ valor }) => valor)) };
}

export function cuerpoDeRecepcion(lineas: readonly LineaRecepcion[]): RecibirTraspasoRequest {
  return { lineas: lineas.map(({ variante_id, recibida }) => ({ variante_id, cantidad: recibida })) };
}

/** Existencia de una variante por sucursal, como la publica el detalle del producto (sin fila es cero). */
export type ExistenciasPorSucursal = Readonly<Record<number, number>>;

export function existenciasPorSucursal(stock: readonly { sucursal_id: number; stock_actual: string }[] | undefined): ExistenciasPorSucursal | undefined {
  if (stock === undefined) return undefined;

  return Object.fromEntries(stock.map(({ sucursal_id, stock_actual }) => [sucursal_id, aMilesimas(stock_actual) / 1000]));
}

/**
 * Existencia en el origen del alta. Con `sucursales.todas` el origen puede ser otra sucursal: se
 * lee del stock por sucursal; sin él, `stock_actual` solo vale para la sucursal del usuario.
 */
export function existenciaEnOrigen(
  fuente: { stock_actual?: number; existencias?: ExistenciasPorSucursal },
  origen: number | null,
  propia: number | null,
): number | null {
  if (origen === null) return null;
  if (fuente.existencias !== undefined) return origen in fuente.existencias ? fuente.existencias[origen] : 0;

  return origen === propia ? (fuente.stock_actual ?? null) : null;
}
