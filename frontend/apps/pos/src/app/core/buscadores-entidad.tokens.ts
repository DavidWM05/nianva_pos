import { InjectionToken } from '@angular/core';
import type { VarianteAtributo } from '@nianva/domain-inventario';
import { BuscadorDeHijos, BuscadorEntidad, EntidadBuscable } from '@nianva/ui-shared';

/**
 * Un token de inyeccion por tipo de entidad "buscable" (ver
 * EntidadSelectorComponent en ui-shared). Viven en app/core, no en
 * ui-shared ni en el modulo que implementa cada uno, porque son un
 * concepto de la app (que entidades de dominio existen) que tanto el
 * modulo consumidor (Precios, TPV) como el modulo que la expone
 * (Inventario, CRM) necesitan referenciar sin importarse entre si --
 * solo app.config.ts conecta ambos lados.
 */
export const BUSCADOR_PRODUCTO = new InjectionToken<BuscadorEntidad>('BUSCADOR_PRODUCTO');
export interface VarianteDeProductoBuscable extends EntidadBuscable {
  atributos?: VarianteAtributo[];
  codigo?: string | null;
}
export const BUSCADOR_VARIANTE_DE_PRODUCTO = new InjectionToken<BuscadorDeHijos<VarianteDeProductoBuscable>>(
  'BUSCADOR_VARIANTE_DE_PRODUCTO',
);
export const BUSCADOR_CATEGORIA = new InjectionToken<BuscadorEntidad>('BUSCADOR_CATEGORIA');
export const BUSCADOR_DEPARTAMENTO = new InjectionToken<BuscadorEntidad>('BUSCADOR_DEPARTAMENTO');
/** Prerrequisito de TPV (buscador de cliente para la pantalla de venta). */
// DAT-08 (D-2): el cliente se identifica por su ulid.
export const BUSCADOR_CLIENTE = new InjectionToken<BuscadorEntidad<EntidadBuscable<string>>>('BUSCADOR_CLIENTE');
export const BUSCADOR_PROVEEDOR = new InjectionToken<BuscadorEntidad>('BUSCADOR_PROVEEDOR');
/**
 * No hay un rol "repartidor" formal sembrado (solo admin/vendedor) --
 * repartidor_id en Pedidos solo referencia cualquier fila de `usuarios`.
 * Prerrequisito de Delivery (asignar repartidor a un pedido).
 */
export const BUSCADOR_USUARIO = new InjectionToken<BuscadorEntidad>('BUSCADOR_USUARIO');
/**
 * UnidadMedidaController::index() no pagina ni busca por texto (catalogo
 * chico, <20 filas tipico) -- el adapter filtra client-side sobre la
 * lista completa ya cargada. Prerrequisito de Producción (unidad_medida_id
 * en Insumos/RecetaIngrediente).
 * Correccion (UI19-H6c3): index() ya pagina; el adapter pide rows=100 para
 * seguir trabajando con la lista plana.
 */
export const BUSCADOR_UNIDAD_MEDIDA = new InjectionToken<BuscadorEntidad>('BUSCADOR_UNIDAD_MEDIDA');
/** Prerrequisito de Producción (elegir insumos al armar los ingredientes de una receta). */
export const BUSCADOR_INSUMO = new InjectionToken<BuscadorEntidad>('BUSCADOR_INSUMO');
/**
 * RecetaController::recetasIndex() pagina pero no busca por texto (solo
 * filtra por `variante_id`) -- el adapter filtra client-side sobre una
 * pagina grande, mismo compromiso que InsumoBuscadorService. Prerrequisito
 * de Producción (elegir receta al crear una orden de producción).
 */
export const BUSCADOR_RECETA = new InjectionToken<BuscadorEntidad>('BUSCADOR_RECETA');
/**
 * Venta no tiene `nombre` propio -- el adapter arma una etiqueta
 * "Venta #id - cliente - $total". Prerrequisito de Ventas a Plazos (elegir
 * la venta sobre la que se arma un plan de pago).
 */
// DAT-08: la venta se identifica por su ulid.
export const BUSCADOR_VENTA = new InjectionToken<BuscadorEntidad<EntidadBuscable<string>>>('BUSCADOR_VENTA');

/** Selección de listas de precio activas para una operación de venta. */
export const BUSCADOR_LISTA_PRECIO = new InjectionToken<BuscadorEntidad>('BUSCADOR_LISTA_PRECIO');

export interface PresentacionBuscable extends EntidadBuscable { factor: string; }
export const BUSCADOR_PRESENTACION = new InjectionToken<BuscadorDeHijos<PresentacionBuscable>>('BUSCADOR_PRESENTACION');

export const BUSCADOR_SUCURSAL = new InjectionToken<BuscadorEntidad>('BUSCADOR_SUCURSAL');
export const BUSCADOR_METODO_PAGO = new InjectionToken<BuscadorEntidad>('BUSCADOR_METODO_PAGO');
