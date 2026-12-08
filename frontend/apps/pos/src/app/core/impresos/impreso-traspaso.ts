import type { ImpresoTraspasoResource } from '@nianva/api-contrato';
import { estadoVisual } from '@nianva/ui-feedback';
import { fechaSolo } from '@nianva/ui-format';
import type { CeldaImpreso, Impreso } from '@nianva/ui-print';

type Linea = NonNullable<ImpresoTraspasoResource['traspaso']['lineas']>[number];
type Lote = NonNullable<Linea['lotes']>[number];

/**
 * C4 (UI-12): la remisión de un traspaso a partir de su foto (`GET .../impreso`). Sirve a quien
 * lleva la mercancía: el origen, el destino, lo enviado con sus lotes y las firmas de quien envía y
 * quien recibe. Ya recibido, agrega lo recibido, el faltante y su valor tal como los publica el
 * servidor; no calcula nada (DAT-03).
 *
 * El pie del ticket de venta no aplica a una remisión, y el logo no se imprime (es un recurso de red).
 */
export function impresoDeTraspaso(foto: ImpresoTraspasoResource): Impreso {
  const { encabezado, traspaso } = foto;
  const recibido = traspaso.estado === 'recibido';
  const vacias: CeldaImpreso[] = recibido ? [{ texto: '' }, { texto: '' }] : [];

  return {
    titulo: 'Remisión de traspaso',
    encabezado: {
      empresa: encabezado.empresa,
      rfc: encabezado.rfc,
      telefono: encabezado.telefono,
      sucursal: encabezado.sucursal,
      folio: encabezado.folio,
      fecha: encabezado.fecha,
      usuario: encabezado.usuario,
    },
    datos: [
      { etiqueta: 'Origen', valor: traspaso.sucursal_origen_nombre },
      { etiqueta: 'Destino', valor: traspaso.sucursal_destino_nombre },
      { etiqueta: 'Estado', valor: estadoVisual('traspaso', traspaso.estado)?.etiqueta ?? traspaso.estado },
    ],
    tabla: {
      columnas: [
        { titulo: 'Producto', numerica: false },
        { titulo: 'Enviado', numerica: true },
        ...(recibido ? [{ titulo: 'Recibido', numerica: true }, { titulo: 'Faltante', numerica: true }] : []),
      ],
      filas: (traspaso.lineas ?? []).flatMap((linea) => [
        [
          { texto: descripcion(linea) },
          { cantidad: linea.cantidad_enviada, unidad: '' },
          ...(recibido ? [
            { cantidad: linea.cantidad_recibida ?? '0', unidad: '' },
            { cantidad: linea.cantidad_faltante ?? '0', unidad: '' },
          ] : []),
        ],
        ...(linea.lotes ?? []).map((lote): CeldaImpreso[] => [{ texto: textoDeLote(lote) }, { cantidad: lote.cantidad, unidad: '' }, ...vacias]),
      ]),
    },
    totales: recibido && traspaso.valor_faltante && Number(traspaso.valor_faltante) !== 0
      ? [{ etiqueta: 'Valor del faltante', importe: traspaso.valor_faltante, destacado: true }]
      : [],
    pagos: [],
    firmas: [
      { etiqueta: 'Envía', nombre: traspaso.enviado_por_nombre },
      { etiqueta: 'Recibe', nombre: traspaso.recibido_por_nombre },
    ],
    pie: null,
  };
}

function descripcion(linea: Linea): string {
  return linea.variante_nombre ? `${linea.producto_nombre} (${linea.variante_nombre})` : linea.producto_nombre;
}

function textoDeLote(lote: Lote): string {
  const codigo = lote.codigo ? `Lote ${lote.codigo}` : 'Lote sin código';
  const caducidad = lote.fecha_caducidad ? fechaSolo(lote.fecha_caducidad.slice(0, 10)) : null;

  return caducidad ? `${codigo} · caduca ${caducidad}` : codigo;
}
