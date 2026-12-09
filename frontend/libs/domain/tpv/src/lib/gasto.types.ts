import type { GastoResource } from '@nianva/api-contrato';

/** GastoResource del backend (backend/app/Modules/Gastos), generado desde docs/api/openapi.json (API-08). */
export type Gasto = Pick<GastoResource, 'id' | 'descripcion' | 'monto' | 'fecha'>;
export type GastoDetalle = GastoResource;
