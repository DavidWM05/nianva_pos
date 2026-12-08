import type { SucursalTraspasoResource, TraspasoResource } from '@nianva/api-contrato';

/** Fila del listado de traspasos, con el mismo contrato que el registro. */
export type Traspaso = TraspasoResource;

/** Línea de un traspaso: lo enviado, lo recibido y el faltante valorizado. */
export type LineaTraspaso = NonNullable<TraspasoResource['lineas']>[number];

/** Sucursal activa que se puede elegir como destino o en los filtros. */
export type SucursalTraspaso = SucursalTraspasoResource;
