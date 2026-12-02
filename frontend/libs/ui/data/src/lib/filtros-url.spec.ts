import { convertToParamMap } from '@angular/router';
import { describe, expect, it } from 'vitest';

import { construirQueryFiltros, leerFiltrosUrl } from './filtros-url';

describe('filtros URL', () => {
  it('lee solo las claves declaradas y conserva el valor vacio de un filtro', () => {
    const params = convertToParamMap({
      q: 'café',
      filtro_activo: '',
      filtro_categoria_id: '3',
      page: '2',
      otro: 'no',
    });

    expect(leerFiltrosUrl(params, ['q', 'filtro_activo', 'filtro_categoria_id'])).toEqual({
      q: 'café',
      filtro_activo: '',
      filtro_categoria_id: '3',
    });
  });

  it('convierte los valores y descarta null/undefined, pero conserva el vacio', () => {
    expect(
      construirQueryFiltros({
        q: 'café',
        filtro_activo: '',
        filtro_precio_venta_min: 10,
        filtro_categoria_id: null,
        filtro_departamento_id: undefined,
        filtro_con_existencia: false,
      }),
    ).toEqual({
      q: 'café',
      filtro_activo: '',
      filtro_precio_venta_min: '10',
      filtro_con_existencia: 'false',
    });
  });
});
