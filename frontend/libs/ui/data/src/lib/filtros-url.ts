import { inject, Injectable } from '@angular/core';
import { ActivatedRoute, ParamMap, Router } from '@angular/router';

export type ValorUrl = string | number | boolean | null | undefined;

/** Lee de la URL solo los filtros declarados; los parametros ajenos no se mezclan. */
export function leerFiltrosUrl(params: ParamMap, claves: readonly string[]): Record<string, string> {
  const filtros: Record<string, string> = {};

  for (const clave of claves) {
    const valor = params.get(clave);
    if (valor !== null) {
      filtros[clave] = valor;
    }
  }

  return filtros;
}

/**
 * Query params de filtros. Conserva el texto vacio (`filtro_activo=`) porque es la forma de pedir
 * "todos" cuando el backend tiene un filtro por defecto; descarta null/undefined.
 */
export function construirQueryFiltros(filtros: Record<string, ValorUrl>): Record<string, string> {
  const parametros: Record<string, string> = {};

  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor === null || valor === undefined) continue;
    parametros[clave] = String(valor);
  }

  return parametros;
}

/** Ayudante para que una pantalla lea y escriba sus filtros en la URL sin recargar. */
@Injectable({ providedIn: 'root' })
export class FiltrosUrlService {
  private readonly router = inject(Router);
  private readonly ruta = inject(ActivatedRoute);

  leer(claves: readonly string[]): Record<string, string> {
    const params = this.ruta.snapshot.queryParamMap;
    return params === undefined ? {} : leerFiltrosUrl(params, claves);
  }

  escribir(filtros: Record<string, ValorUrl>): void {
    void this.router.navigate([], {
      relativeTo: this.ruta,
      queryParams: construirQueryFiltros(filtros),
      replaceUrl: true,
    });
  }
}
