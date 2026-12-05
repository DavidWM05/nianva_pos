import { cantidadANumero } from '@nianva/ui-format';
import { Injectable, inject } from '@angular/core';
import { BuscadorDeHijos } from '@nianva/ui-shared';
import { Observable, map } from 'rxjs';

import { ProductoService, type ProductoVariante } from '@nianva/domain-inventario';

import { VarianteDeProductoBuscable } from '../../core/buscadores-entidad.tokens';

/**
 * "Hijos" de un producto = sus variantes. La etiqueta es el `nombre` armado
 * por sus atributos (ARQ-07), o "Variante #id" si no tiene, y se expone
 * como EntidadBuscable, para que
 * EntidadSelectorComponent (generico) no necesite saber nada de
 * producto-variantes.
 */
@Injectable({ providedIn: 'root' })
export class VariantesDeProductoBuscadorService extends BuscadorDeHijos<VarianteDeProductoBuscable> {
  private readonly productoService = inject(ProductoService);

  protected admite(_variante: ProductoVariante): boolean {
    return true;
  }

  hijosDe(productoId: number): Observable<VarianteDeProductoBuscable[]> {
    return this.productoService.obtener(productoId).pipe(
      map(({ producto }) =>
        (producto.variantes ?? []).filter((variante) => this.admite(variante)).map((variante) => ({
          id: variante.id,
          nombre: variante.nombre ?? `Variante #${variante.id}`,
          atributos: variante.atributos,
          codigo: variante.codigo_barras,
          stock_actual: variante.stock_actual === undefined ? undefined : cantidadANumero(variante.stock_actual),
        })),
      ),
    );
  }
}

@Injectable({ providedIn: 'root' })
export class VariantesActivasDeProductoBuscadorService extends VariantesDeProductoBuscadorService {
  protected override admite(variante: ProductoVariante): boolean {
    return variante.activo;
  }
}
