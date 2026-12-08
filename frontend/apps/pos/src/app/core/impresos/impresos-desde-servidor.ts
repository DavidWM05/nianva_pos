import type { ImpresoAbonoResource, ImpresoCorteResource, ImpresoVentaResource } from '@nianva/api-contrato';
import { fechaSolo } from '@nianva/ui-format';
import type { CeldaImpreso, EncabezadoImpreso, Impreso, PagoImpreso, RenglonImpreso } from '@nianva/ui-print';

/**
 * Traduce la foto de cada documento (A6, `GET .../impreso`) al impreso genérico de `ui/print`. No
 * calcula nada (UI-12, DAT-03): cada importe es el que publica el servidor; solo se omiten los
 * renglones en cero que no aportan (un descuento que no hubo).
 *
 * El logo (`logo_url`) no se imprime: es un recurso de red y los impresos no tienen dependencias de
 * red (UI-12).
 */
type EncabezadoDelServidor = ImpresoVentaResource['encabezado'];
type PagoDelServidor = ImpresoVentaResource['pagos'][number];

export function impresoDeVenta(venta: ImpresoVentaResource): Impreso {
  const { totales, credito } = venta;
  const vencimiento = credito?.fecha_vencimiento ? fechaSolo(credito.fecha_vencimiento) : null;
  const pie = [vencimiento ? 'Vencimiento: ' + vencimiento : null, venta.pie.mensaje_ticket].filter(Boolean).join(' · ');

  return {
    titulo: 'Ticket de venta',
    encabezado: encabezado(venta.encabezado),
    tabla: {
      columnas: [
        { titulo: 'Descripción', numerica: false },
        { titulo: 'Cant.', numerica: true },
        { titulo: 'Importe', numerica: true },
      ],
      filas: venta.lineas.map((linea) => [
        {
          texto: descripcionDeLinea(linea),
          detalle: linea.precio_unitario,
          ...(linea.mayoreo_desde == null ? {} : {
            anotacion: { etiqueta: 'Mayoreo desde', cantidad: linea.mayoreo_desde },
          }),
        },
        { cantidad: linea.cantidad, unidad: linea.presentacion_nombre ?? linea.unidad_medida_nombre ?? '' },
        { dinero: linea.subtotal },
      ]),
    },
    totales: [
      ...renglonSiNoEsCero('Descuento de cupón', totales.descuento_cupon),
      ...renglonSiNoEsCero('Descuento', totales.descuento_manual),
      ...renglonSiNoEsCero('Abono previo', totales.abono_previo),
      { etiqueta: 'Total', importe: totales.total, destacado: true },
      ...(credito ? [
        { etiqueta: 'A crédito', importe: credito.monto_credito, destacado: false },
        { etiqueta: 'Saldo pendiente', importe: credito.saldo_pendiente, destacado: false },
      ] : []),
    ],
    pagos: venta.pagos.map(pago),
    pie: pie || null,
  };
}

export function impresoDeCorte(corte: ImpresoCorteResource): Impreso {
  const { totales } = corte;
  // D25: con el cierre ciego el servidor omite el teórico y la diferencia; el corte trae solo lo contado.
  const conEsperado = 'total_teorico' in totales;

  return {
    titulo: 'Corte de caja',
    encabezado: encabezado(corte.encabezado),
    tabla: {
      columnas: [
        { titulo: 'Método', numerica: false },
        ...(conEsperado ? [{ titulo: 'Teórico', numerica: true }] : []),
        { titulo: 'Contado', numerica: true },
        ...(conEsperado ? [{ titulo: 'Diferencia', numerica: true }] : []),
      ],
      filas: corte.lineas.map((metodo): CeldaImpreso[] => [
        { texto: metodo.nombre },
        ...dineroSiHay(metodo.total_teorico),
        { dinero: metodo.monto_contado },
        ...dineroSiHay(metodo.diferencia),
      ]),
    },
    totales: [
      ...renglonSiHay('Total teórico', totales.total_teorico),
      ...renglonSiHay('Total contado', totales.monto_contado),
      ...renglonSiHay('Retiros', totales.total_retiros),
      ...renglonSiHay('Depósitos', totales.total_depositos),
      ...renglonSiHay('Diferencia', totales.diferencia, true),
    ],
    pagos: [],
    pie: corte.pie.mensaje_ticket,
  };
}

export function impresoDeAbono(abono: ImpresoAbonoResource): Impreso {
  const { totales } = abono;

  return {
    titulo: 'Comprobante de abono',
    encabezado: encabezado(abono.encabezado),
    tabla: null,
    totales: [
      { etiqueta: 'Saldo anterior', importe: totales.saldo_anterior, destacado: false },
      { etiqueta: 'Abono', importe: totales.abono, destacado: true },
      { etiqueta: 'Saldo nuevo', importe: totales.saldo_nuevo, destacado: false },
    ],
    pagos: abono.pagos.map(pago),
    pie: abono.pie.mensaje_ticket,
  };
}

function encabezado(datos: EncabezadoDelServidor): EncabezadoImpreso {
  return {
    empresa: datos.empresa,
    rfc: datos.rfc,
    telefono: datos.telefono,
    sucursal: datos.sucursal,
    folio: datos.folio,
    fecha: datos.fecha,
    usuario: datos.usuario,
  };
}

function descripcionDeLinea(linea: ImpresoVentaResource['lineas'][number]): string {
  const producto = linea.variante?.producto_nombre ?? 'Producto';
  const variante = linea.variante?.nombre ? ` (${linea.variante.nombre})` : '';

  return `${producto}${variante}`;
}

function pago(datos: PagoDelServidor): PagoImpreso {
  return { etiqueta: datos.nombre ?? 'Método eliminado', importe: datos.monto };
}

function renglonSiNoEsCero(etiqueta: string, importe: string): RenglonImpreso[] {
  return Number(importe) === 0 ? [] : [{ etiqueta, importe, destacado: false }];
}

function renglonSiHay(etiqueta: string, importe: string | null | undefined, destacado = false): RenglonImpreso[] {
  return importe === null || importe === undefined ? [] : [{ etiqueta, importe, destacado }];
}

/** D25: una celda de dinero que el servidor puede omitir (cierre ciego). */
function dineroSiHay(importe: string | undefined): CeldaImpreso[] {
  return importe === undefined ? [] : [{ dinero: importe }];
}
