import { Injectable, signal } from '@angular/core';

export type TamanoTexto = 'normal' | 'grande' | 'muy-grande';

const CLAVE = 'nv-tamano-texto';
const ATRIBUTO = 'data-nv-tamano-texto';
const TAMANO_POR_DEFECTO: TamanoTexto = 'normal';

/**
 * Preferencia de tamaño de texto del equipo. Los factores viven en
 * `libs/ui/tokens/src/styles/tamano-texto.css`: normal 100%, grande 112.5% y
 * muy grande 125% del font-size raíz.
 */
@Injectable({ providedIn: 'root' })
export class TamanoTextoService {
  private readonly documento = document;
  /** La preferencia elegida, para que el menu de usuario marque la opcion. */
  readonly preferenciaActual = signal<TamanoTexto>(TAMANO_POR_DEFECTO);

  inicializar(): void {
    this.preferenciaActual.set(this.preferencia());
    this.aplicar(this.preferenciaActual());
  }

  establecer(tamano: TamanoTexto): void {
    try {
      localStorage.setItem(CLAVE, tamano);
    } catch {
      // Sin almacenamiento (modo privado, bloqueado): se aplica solo en esta sesion.
    }

    this.preferenciaActual.set(tamano);
    this.aplicar(tamano);
  }

  preferencia(): TamanoTexto {
    return this.leer() ?? TAMANO_POR_DEFECTO;
  }

  private leer(): TamanoTexto | null {
    let valor: string | null;

    try {
      valor = localStorage.getItem(CLAVE);
    } catch {
      return null;
    }

    return valor === 'normal' || valor === 'grande' || valor === 'muy-grande' ? valor : null;
  }

  private aplicar(tamano: TamanoTexto): void {
    this.documento.documentElement.setAttribute(ATRIBUTO, tamano);
  }
}
