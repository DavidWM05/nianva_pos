export interface EtiquetaInventario {
  nombre: string;
  codigo: string | null;
  cantidad: number;
  precio?: string | null;
  categoria?: string | null;
  mayoreo?: { desde: string; precio: string };
}

export type FormatoEtiquetas = 'carta' | 'termica';

export const MAXIMO_ETIQUETAS = 2000;
export const ETIQUETAS_POR_HOJA = 30;

export function formatoCodigo(codigo: string): 'EAN13' | 'CODE128' {
  if (!/^\d{13}$/.test(codigo)) return 'CODE128';
  const suma = [...codigo.slice(0, 12)].reduce((total, digito, indice) =>
    total + Number(digito) * (indice % 2 === 0 ? 1 : 3), 0);
  return (10 - suma % 10) % 10 === Number(codigo[12]) ? 'EAN13' : 'CODE128';
}

export function prepararEtiquetas(lineas: readonly EtiquetaInventario[], agrupar = false) {
  const imprimibles = lineas.filter((linea) => linea.codigo?.trim() &&
    Number.isSafeInteger(linea.cantidad) && linea.cantidad > 0);
  const sinCodigo = lineas.filter((linea) => !linea.codigo?.trim()).map((linea) => linea.nombre);
  const total = imprimibles.reduce((suma, linea) => suma + linea.cantidad, 0);
  const excedeLimite = total > MAXIMO_ETIQUETAS;
  const paginas: EtiquetaInventario[][] = [];
  if (!excedeLimite) {
    const ordenadas = agrupar
      ? [...imprimibles].sort((a, b) => (a.categoria ?? '').localeCompare(b.categoria ?? ''))
      : imprimibles;
    let pagina: EtiquetaInventario[] = [];
    for (const articulo of ordenadas) {
      for (let indice = 0; indice < articulo.cantidad; indice++) {
        if (pagina.length === 0) paginas.push(pagina);
        pagina.push(articulo);
        if (pagina.length === ETIQUETAS_POR_HOJA) pagina = [];
      }
    }
  }
  return { paginas, total, sinCodigo, excedeLimite };
}
