# Estándares de Nianva POS

> **Estado:** APROBADO, 2026-10-30. Manda sobre `.claude/CLAUDE.md` y los documentos previos;
> el código se alinea en el saneamiento de la Fase 1 (C1-C11).

## Para qué existen

Nianva POS será **un solo código** para varios giros (ropa, zapatería, abarrotes con granel,
papelería…), con módulos especiales (Agenda para barbería y belleza), versiones con distinto
precio (Lite, Pro, Full) y varios entornos (escritorio monocaja, LAN multi-tienda, servidor
propio o rentado, SaaS).

En Nianva POS Lite, cada regla de este documento ya se rompió al menos una vez, y el arreglo
costó un parche vista por vista. Por eso aquí cada regla dice:

- **Regla**: qué se hace o qué está prohibido.
- **Por qué**: la falla real que la motivó (L-xx, ver la [tabla de lecciones](#lecciones-de-origen)).
- **Cómo se verifica**: test, lint, CI o revisión. Una regla sin verificación es un deseo.
- **Desde**: la fase del plan en que empieza a exigirse.

El estado de cada regla, fase por fase, está en
[SEGUIMIENTO_FASES.md](../SEGUIMIENTO_FASES.md).

## Índice

| Archivo | Prefijo | Contenido |
|---|---|---|
| [01_arquitectura.md](01_arquitectura.md) | ARQ | Capas, módulos, features por plan, giros, estructura Nx |
| [02_datos.md](02_datos.md) | DAT | Cantidades, dinero, fotos por línea, libros, folios, migraciones |
| [03_seguridad.md](03_seguridad.md) | SEG | Tenant y sucursal, permisos, XSS, autorizaciones de supervisor, respaldos |
| [04_api.md](04_api.md) | API | `/api/v1`, sobres de respuesta, errores, paginación, idempotencia |
| [05_ui_sistema_diseno.md](05_ui_sistema_diseno.md) | UI | Tokens, temas, componentes, plantillas de pantalla y de reporte, impresos, shell y navegación |
| [06_proceso_y_calidad.md](06_proceso_y_calidad.md) | PRO | Tests, líneas base, encargos a DS, revisión y checklist de cierre |

## Jerarquía

1. **Estos estándares.**
2. Las instrucciones para agentes (`.claude/CLAUDE.md`), que deben resumirlos sin contradecirlos.
3. Los documentos anteriores de `docs/`, como `MANUAL_TECNICO.md`, `nucleo_arquitectura.md`,
   `01`-`04_*.md`, `API_SPECIFICATION.md` y `consideraciones_futuras.md`. Siguen siendo
   referencia de **por qué** se construyó lo que hay; donde contradigan un estándar, gana el
   estándar y el documento se corrige en la Fase 1.

## Cómo se cambia un estándar

- Solo por decisión explícita del responsable.
- El cambio se hace en el archivo, con una línea en la [bitácora de cambios](#bitácora-de-cambios)
  (fecha, ID, motivo).
- Una excepción puntual se anota en el estándar afectado (sección "Excepciones") con fecha,
  alcance y motivo. Ninguna excepción se infiere de código existente.
- **Prohibido** relajar un estándar para que pase un cambio. Si la regla estorba, se discute
  primero.

## Glosario

| Término | Significado |
|---|---|
| **Tenant** | Un negocio cliente. En SaaS comparte la BD con otros (`tenant_id`); en local hay uno solo. |
| **Sucursal** | Una tienda del tenant. También es el almacén. |
| **Terminal** | Una caja física (equipo) dentro de una sucursal. Abre sesiones de caja. |
| **Producto** | La ficha: nombre, categoría, impuestos, unidad base, precio y costo por defecto. |
| **Variante (SKU)** | Lo que se vende y se cuenta. Todo producto tiene al menos una. Puede tener precio y costo propios; si no, hereda los del producto. |
| **Atributo** | Dimensión de la variante definida por el giro (talla, color, número, sabor, presentación…). |
| **Presentación** | Forma de venta o compra con factor sobre la unidad base (caja de 12 = 12 pza). |
| **Granel** | Variante que se vende en cantidad decimal (kg, m, l). |
| **Foto de línea** | Copia inmutable en cada línea de documento de precio, costo, impuesto, descuento y regla aplicada al momento de la operación. |
| **Libro** | Tabla de movimientos de solo inserción con saldo antes y después (stock, crédito, caja). El saldo actual es una proyección del libro. |
| **Giro** | Perfil de negocio: atributos, unidades, categorías semilla, etiquetas y módulos sugeridos. Es configuración, no código. |
| **Plan** | Paquete comercial del tabulador (`LITE_MONOCAJA`, `PRO_*`, `FULL_*`, `SAAS_*`): features más límites. |
| **Feature** | Capacidad activable (`apartados`, `credito_clientes`, `agenda`…). La concede el plan y la puede apagar el tenant. |
| **DS** | El agente externo que implementa encargos a partir de un prompt. |

## Decisiones tomadas

Tomadas por el responsable el 2026-10-30.

| ID | Pregunta | Decisión | Regla |
|---|---|---|---|
| D1 | Identificador público de las tablas transaccionales | `id` bigint interno más `ulid` público | DAT-08 |
| D2 | Política de costo del inventario | Costo promedio ponderado por variante y sucursal, más el último costo guardado como dato informativo. El que se usa en la foto de la línea es el promedio | DAT-15 |
| D3 | Precisión de las cantidades | `decimal(14,3)` (gramos o mililitros); subir a 4 solo si algún giro lo pide | DAT-01 |
| D4 | Dónde se declara el `error_code` de una excepción de negocio | En cada excepción, con un manejador genérico en `bootstrap/app.php` en lugar del mapa central (C1) | API-04 |
| D5 | Dónde vive la orquestación entre módulos | En Actions de aplicación; se retira la lista de "orquestación en Controller" (C11) | ARQ-03 |

## Conflictos con lo existente (se resuelven en el saneamiento de la Fase 1)

| # | Hoy en Pro | Dónde | Estándar | Acción en Fase 1 |
|---|---|---|---|---|
| C1 | Las excepciones de negocio se mapean a `error_code` en un bloque central (95 menciones) | `backend/bootstrap/app.php`; `.claude/CLAUDE.md` §3 | API-04 | **Resuelto el 2026-10-30.** Cada excepción extiende `ExcepcionNegocio` y declara su `error_code`; `bootstrap/app.php` solo registra el manejador genérico. Catálogo en [catalogo_error_code.md](catalogo_error_code.md) |
| C2 | Las Policies existen, pero ningún controlador llama `authorize()` | `.claude/CLAUDE.md` §3; búsqueda de `authorize(` sin resultados en `backend/app` | SEG-03 | **Resuelto el 2026-10-30.** Decisión del responsable: el middleware `permiso:*` es la única autoridad y las Policies se retiran. Tests `RutasConPermisoTest` y `MatrizPermisosTest` |
| C3 | Algunos endpoints aceptan `sucursal_id` del request (`ProductoVarianteController::store`, `VentaController::store`) | `docs/consideraciones_futuras.md` (sección "`sucursal_id` aceptado como campo de request…") | SEG-02 | **Resuelto el 2026-10-30.** `Nucleo/Support/SucursalOperacion` (permiso `sucursales.todas`) en cotizaciones, pedidos, stock de insumos, nóminas y reporte de ventas; test `SucursalDelContextoTest`. La terminal se suma en la Fase 4 |
| C4 | `codigo_barras` es `UNIQUE` global | `Inventario/Database/Migrations/2026_07_21_000005_create_producto_variantes_table.php:16`; `ProductoVarianteController:67,84` | DAT-09 | **Resuelto el 2026-10-30.** `producto_variantes` con `tenant_id` propio, `UNIQUE (tenant_id, codigo_barras)` y validación con scope; test de esquema `UnicidadConTenantTest` |
| C5 | Rutas sin versión (`/api/...`) | `backend/routes/api.php`, `bootstrap/app.php` | API-01 | **Resuelto el 2026-10-30.** `apiPrefix: 'api/v1'`; las rutas de sesión de Sanctum quedan sin versión; el frontend lee `config.json` al arrancar. Test `RutasVersionadasTest` |
| C6 | Cantidades `int` y variantes fijas `talla`/`color` | `ProductoVariante.php:15` (Fillable) y migraciones de Inventario | DAT-01, ARQ-07 | Se reescriben en la Fase 3 (esquema nuevo, no `add_*`) |
| C7 | `#[Fillable]` desincronizado descarta campos sin avisar | `docs/consideraciones_futuras.md` ("Auditar… `#[Fillable]` desincronizado") | DAT-14 | **Resuelto el 2026-10-30.** `preventSilentlyDiscardingAttributes`, `preventLazyLoading` y `preventAccessingMissingAttributes` fuera de producción; test `ModelosEstrictosTest` |
| C8 | Validación en el controlador (`$request->validate`) | p. ej. `ConfiguracionController.php:49` | ARQ-02 | **Resuelto el 2026-10-30**, en 5 lotes: ningún controller valida en línea (`EntradasTipadasTest`, sin pendientes). Fuera: el middleware `RequiereDosFactorReciente`, y los Services, que aún reciben arreglos |
| C9 | Medición del 2026-10-30: backend 296/296 en verde; frontend 419/420, con 1 fallo por *timeout* de 5 s en `ventas-list.component.spec.ts` ("anular pide un motivo…"), probablemente intermitente bajo carga. No hay CI que lo exija | Suites backend y frontend | PRO-02 | **Resuelto el 2026-10-31.** CI bloqueante con ambas suites y `master` protegido (ruleset `proteger-master`); el spec de `ventas-list` no se reprodujo en más de 20 corridas y queda vigilado en CI. Los specs con `vi.useFakeTimers()` restauran el reloj en `afterEach` |
| C10 | Estilos por vista (111 SCSS), sin modo oscuro y montos sin formato | `frontend/apps/**` | UI-01 a UI-06 | Se regeneran las pantallas sobre `libs/ui/*` (Fase 2) |
| C11 | Excepción "orquestación en Controller" con instancias numeradas | `.claude/CLAUDE.md` §2; `API_SPECIFICATION.md` §14 | ARQ-03 | **Resuelto el 2026-10-30.** Cuatro Actions en `app/Aplicacion/`; la lista de excepciones se retiró. Grafo verificado por `DependenciasEntreModulosTest` (las extensiones dependen solo de los módulos base) |

## Lecciones de origen

Cada lección es un hecho ocurrido. Las de Lite tienen el commit o el archivo; las de Pro, el documento o el hallazgo.

| ID | Qué pasó | Reglas que lo evitan |
|---|---|---|
| L-01 | XSS: el TPV de Lite armaba HTML con `innerHTML` y nombres de producto sin escapar | SEG-04, UI-15 |
| L-02 | `escapeAttr()` se usaba en el carrito sin estar definida; reventaba al aplicar "3 por $X" | PRO-05, ARQ-08 |
| L-03 | IDOR: el kardex, `buscarTicket`, el detalle de venta y la ficha de cliente aceptaban ids o `sucursal_id` de otra sucursal | SEG-01, SEG-02 |
| L-04 | `CreditoCliente::abonar` usaba `FOR UPDATE` sin transacción; un doble clic podía duplicar el abono | ARQ-04, API-07 |
| L-05 | La clave de admin del TPV no tenía límite de intentos | SEG-05 |
| L-06 | Los cambios de devolución guardaban `costo_unitario = 0` por un `?? 0`; un commit decía haberlo corregido | DAT-03, PRO-04 |
| L-07 | `Compra` escribía kardex aunque el `UPDATE` de stock no tocara ninguna fila | DAT-04 |
| L-08 | Kardex sin carga inicial: hubo que reconstruir el saldo de apertura desde el stock actual | DAT-05 |
| L-09 | Doble codificación UTF-8 en 265 filas | DAT-12 |
| L-10 | Ventas viejas sin costo congelado: la utilidad histórica cambiaba al editar el costo | DAT-03 |
| L-11 | La rotación del token CSRF en cada POST rompía las impresiones en iframe | SEG-06 |
| L-12 | Respaldos guardados dentro del docroot, descargables | SEG-08 |
| L-13 | La validación del SQL a restaurar era frágil (comentarios, cadenas, `/*! */`) | DAT-13, SEG-08 |
| L-14 | Los tickets mostraban el nombre interno de la sucursal o la de la sesión, no la del documento | UI-12 |
| L-15 | Al guardar la configuración se borraba el perfil de giro por una variable indefinida | PRO-05, ARQ-02 |
| L-16 | JS que corría antes de existir el DOM dejaba botones sin efecto | UI-02 (componentes, no scripts sueltos) |
| L-17 | DS reescribió `BackupHelperTest` y se perdieron 11 tests | PRO-01, PRO-03 |
| L-18 | DS revirtió cambios de otra sesión (etiquetas) | PRO-06 |
| L-19 | Un parcial pisó la variable `$items` de la vista que lo incluía | UI-02 |
| L-20 | "Ventas netas" dejó de sumar los cambios en un reporte y en otro no | ARQ-09 |
| L-21 | Siete reportes con siete maquetaciones distintas; luego una plantilla | UI-10 |
| L-22 | 170 violaciones visuales (colores fijos, `bg-white`, modo oscuro parchado) | UI-01, UI-03, PRO-03 |
| L-23 | Cantidades crudas ("1.000") y el granel agregado tarde, sobre columnas `int` | DAT-01, UI-05 |
| L-24 | Variantes atadas a talla y color; textos fijos de ropa en vistas | ARQ-07 |
| L-25 | El precio por variante era imposible sin tocar unos 19 archivos que leían `precio_venta` directo | ARQ-05 |
| L-26 | Promociones, mayoreo, "N por $X" y cupones con reglas separadas, sin prioridad ni combinación | ARQ-05 |
| L-27 | Cada cambio de esquema se escribía en tres lugares más una bandera de sesión | DAT-11 |
| L-28 | La misma pantalla con nombres distintos en el menú, el título y el botón que la abre | UI-08 |
| L-29 | Reportes visibles para roles que no debían verlos | SEG-03 |
| L-30 | Los códigos de barras del cliente no se pueden cambiar nunca; en Pro el `UNIQUE` global impide SaaS | DAT-09 |
| L-31 | Pro: `sucursal_id` del request y Policies sin conectar | SEG-02, SEG-03 |
| L-32 | Pro: `#[Fillable]` desincronizado descartó campos en silencio; sin CI, nada impide subir con la suite en rojo | DAT-14, PRO-02 |

## Bitácora de cambios

| Fecha | ID | Cambio |
|---|---|---|
| 2026-10-29 | — | Borrador inicial |
| 2026-10-30 | D1-D5 | La tabla de decisiones abiertas pasa de `02_datos` a este README y suma D4 (API-04) y D5 (ARQ-03), que quedan como propuesta |
| 2026-10-30 | DAT-01, DAT-03 | DAT-01 señala la precisión como decisión abierta D3, y DAT-03 remite el costo unitario a D2 |
| 2026-10-30 | D1-D5 | Decisiones tomadas por el responsable; nueva DAT-15 (costo promedio ponderado) |
| 2026-10-30 | — | Estándares aprobados |
| 2026-10-30 | C1 | Resuelto: `ExcepcionNegocio`, manejador genérico y catálogo generado. Los códigos de CxP pasan a `cuenta_pagar_*` para no repetir los de CxC |
| 2026-10-30 | C4 | Resuelto: unicidad con tenant en código de barras, `insumos.sku` y `gift_cards.codigo` |
| 2026-10-30 | C11 | Resuelto: Actions de aplicación. Decisión del responsable: los módulos de extensión pueden depender de los módulos base, nunca entre sí |
| 2026-10-30 | C7 | Resuelto: modelos estrictos fuera de producción (DAT-14) |
| 2026-10-30 | C2, SEG-03, ARQ-01 | Resuelto: el permiso se verifica solo con el middleware `permiso:*`; se retiran las Policies y SEG-03 y ARQ-01 dejan de mencionarlas |
| 2026-10-30 | C3 | Resuelto: la sucursal sale del usuario; otra solo con `sucursales.todas` y del mismo tenant |
| 2026-10-30 | C8, ARQ-02 | Lote 1: base `SolicitudNegocio`, DTOs en `Modules/<Modulo>/Dtos/` y `EntradasTipadasTest`. ARQ-02 nombra la clase base y el test |
| 2026-10-30 | C8 | Lote 2: Inventario, Precios y Crm. Las ediciones parciales conservan la diferencia entre campo ausente y null (`camposPresentes()`) |
| 2026-10-30 | C8, SEG-02 | Lote 3: extensiones activas. La sucursal se resuelve con `SucursalOperacion` en el `toDto()` del FormRequest; `SucursalDelContextoTest` también revisa `Http/Requests` |
| 2026-10-30 | SEG-12 | Nueva, aprobada por el responsable: PIN de caja para desbloqueo de pantalla (del lado del servidor) y autorización de supervisor; sin login rápido ni cambio de usuario con PIN. Base: `docs/REPORTE_PIN_LITE.md` |
| 2026-10-30 | C8, ARQ-02 | Lote 4: Núcleo (incluida la autenticación), Auditoría y Configuración. ARQ-02 permite sobrescribir `authorize()` solo para guardas del recurso que responden antes de validar, con `abort()` |
| 2026-10-30 | C8 | Resuelto con el lote 5 (módulos congelados): `PENDIENTES` de `EntradasTipadasTest` queda vacía |
| 2026-10-30 | C5, API-01 | Resuelto: `/api/v1`. API-01 aclara que las rutas de sesión de Sanctum quedan fuera del prefijo y que la dirección del backend sale de `config.json` |
| 2026-10-31 | C9 | Resuelto: CI bloqueante con ambas suites y `master` protegido. Quedan abiertos C6 (Fase 3) y C10 (Fase 2) |
| 2026-11-02 | UI-18 | Nueva, aprobada por el responsable: estados de carga (skeleton en la primera carga, indicador en el botón que envía, error con "Reintentar"); desde la Fase 2 |
| 2026-11-02 | — | Fase 1 cerrada: todas las reglas "Desde: Fase 1" tienen su verificación (ver `docs/SEGUIMIENTO_FASES.md`) |
| 2026-11-13 | UI-03 | Decisión del responsable: el tema oscuro se aplica con la clase `.nv-tema-oscuro` en `<html>`; se corrige el estándar en lugar del código |
| 2026-11-14 | C10 | Resuelto: las pantallas se regeneraron sobre `libs/ui/*` (serie 50) y PrimeNG salió del frontend (50n-b). Los módulos congelados quedan exentos por ARQ-10. Queda abierto C6 (Fase 3) |
| 2026-11-14 | — | Fase 2 cerrada: todas sus filas en Hecho (ver `docs/SEGUIMIENTO_FASES.md`); lo que no entró pasó a las Fases 3 y 6 |
| 2026-11-14 | UI-19 | Nueva, aprobada por el responsable: maquetación de página (`ui-page` fija ancho y rejilla por forma; sin anchos propios en pantallas; el TPV, la autenticación y los impresos con maquetación propia); desde la revisión visual al terminar la Fase 6 |
| 2026-11-01 | SEG-10 | Decisión del responsable: el Kardex es la bitácora de inventario (sin fila de auditoría por movimiento); los pivotes de permisos y roles se auditan por configuración |
| 2026-11-01 | API-05 | Decisión del responsable: la cotización acepta precio y descuento manuales solo con `cotizaciones.precio_manual`; la venta siempre recalcula |
| 2026-11-01 | SEG-08 | Decisión del responsable: el test de descarga sin permiso → 403 se exige con la primera ruta de descarga (Fase 6 u 8); hoy no existe ninguna |
| 2026-11-01 | PRO-09 | El checklist de cierre suma "`SEGUIMIENTO_FASES.md` actualizado"; la tabla de seguimiento por regla vive en `docs/SEGUIMIENTO_FASES.md` |
| 2026-11-01 | API-02, API-08 | Decisión del responsable: se parten. API-02 deja el dinero y las cantidades como cadena para la Fase 3 (con DAT-02); API-08, los tipos generados en el frontend para la Fase 2 |
| 2026-11-14 | DAT-02 | Excepción aprobada por el responsable: `insumos.costo` en decimal(12,4) (costo unitario de insumo de producción) |
| 2026-11-15 | ARQ-05, DAT-02 | Decisión del responsable: precio con IVA incluido y tasa por producto con defecto del tenant (IEPS después); precio y costo opcionales por variante que heredan del producto (L-25); reglas con prioridad y bandera `combinable`, cupón combinable por configuración del tenant (L-26); `reglas_precio.valor` y `cupones.valor` se separan en porcentaje y monto. Detalle en `docs/CONTEXTO_MIGRACION.md`, decisión 9 |
| 2026-11-15 | ARQ-05, ARQ-07, DAT-01 | Decisión del responsable: presentaciones con precio propio opcional (si no, precio unitario × factor); listas de precio por cliente con elección manual del cajero con permiso; cupón no combinable descuenta solo líneas sin promoción; perfiles de giro iniciales genérico, ropa/calzado, abarrotes y ferretería. Detalle en `docs/CONTEXTO_MIGRACION.md`, decisión 10 |
| 2026-11-28 | ARQ-06 | Se distingue 403 feature_no_concedida de modulo_no_activo. Cuotas de sucursales y terminales, usuarios ilimitados y 422 limite_plan_excedido al rebasar una cuota. |
| 2026-12-02 | UI-01, PRO-11, API-10 | Decisión del responsable (UI-19): UI-01 suma las paletas por negocio (predefinidas, solo tokens de marca, contraste por paleta, pantallas sin colores de paleta); PRO-11 nueva: los comentarios no se borran y no se entrega código de depuración; API-10 nueva: un registro inactivo no se usa en una operación nueva y el servidor lo rechaza con su `error_code` |
| 2026-12-02 | UI-09, API-06 | Decisión del responsable (UI-19 H6): reglas comunes de filtros de listados (búsqueda única, estado y orden por defecto, relaciones con selector, rangos, sucursal con `sucursales.todas`, filtros en la URL, «Filtros (n)» a 390) y declaración obligatoria con `Listado::aplicar()` y sus operadores; una relación ajena da cero filas |
| 2026-12-02 | PRO-06, PRO-12 | Decisión del responsable: el tema único se mide por commit; PRO-12 nueva: trenes con pruebas dirigidas, ronda local completa en Docker (`tools/ci-local`, mismos pasos que CI) y un PR por tren o fase de 4 a 6 encargos, fusionado con Rebase and merge |
| 2026-12-02 | PRO-12 | Los PR de solo documentación omiten cinco jobs mediante una regla común para GitHub Actions y el lanzador local. Escaneo corre siempre. |
| 2026-12-03 | UI-21 | Nueva, aprobada por el responsable (UI-19 H5-0): dos marcos, el shell administrativo y el espacio de venta del TPV; tokens `superficie-navegacion-*` compartidos y oscuros en ambos temas; barra superior con hueco reservado para el buscador global, sin controles que no funcionen; opciones filtradas por permiso, módulo y concesión; atajos F2, F4/F9 y Esc. Especificación en `docs/ESPECIFICACION_TPV_ADAPTATIVO.md` |
| 2026-12-05 | UI-22 | Nueva, aprobada por el responsable (shell e Inicio, I1 a I7): indicadores con valor, comparación y serie del servidor; día contra el mismo día de la semana anterior y mes contra el mismo tramo del mes anterior, con la etiqueta de lo comparado; sin porcentaje con base 0; sin minigráficas de relleno; ejes acordes al periodo; menú «⋮» solo con acciones reales; grupos por tema filtrados por permiso y concesión |
| 2026-12-11 | UI-01, UI-06, UI-13 | Lenguaje visual V1, apariencia de estados D2 y alertas propias DR6 del rediseño |
