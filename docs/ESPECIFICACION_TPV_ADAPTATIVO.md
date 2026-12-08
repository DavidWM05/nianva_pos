# Especificación del TPV adaptativo (UI19-H5)

> **Estado:** aprobada por el responsable el 2026-12-02, para implementarse por fases (sección
> 11). Sustituye al borrador de diseño que se preparó fuera del repositorio.
> **Base verificada:** master `791c4a59` (2026-12-03).
> **Normativa:** los estándares de `docs/estandares/` mandan sobre este documento. Lo normativo
> de aquí se publica como estándar: el shell y la navegación en **UI-21**. Si una parte de esta
> especificación contradice un estándar o el código, se detiene el cambio afectado y se consulta
> al responsable.

## 0. Cómo leer este documento

- **Existente:** lo que el sistema ya hace hoy. Se verificó contra el código en la base indicada.
- **Diseño:** lo que se construye en H5. Es obligatorio salvo que esté marcado como orientativo.
- **Orientativo:** hipótesis de diseño (anchos, porcentajes, duraciones) que se validan con
  maqueta y con el responsable antes de fijarse. No son reglas.
- **Futuro:** capacidades que no existen y que no entran en la primera entrega. Cada una necesita
  su propia especificación y aprobación (H5-9). La interfaz no las muestra como si funcionaran.

**Objetivo:** un TPV que se adapta al negocio por configuración, con un solo motor de venta y de
precios y un solo sistema de diseño. La primera entrega conserva todo lo que el TPV hace hoy; lo
nuevo se agrega por fases.

## 1. Decisiones tomadas

1. **Imágenes de producto.** `productos.imagen_url` existe y la API la acepta, pero ninguna
   pantalla la captura. Antes del catálogo adaptable hay un encargo de backend y formulario para
   subirla y mostrarla (B2).
2. **Efectivo recibido y cambio.** Se guardan en la venta y salen en el ticket y en la
   reimpresión (B3). El corte de caja sigue sumando el importe aplicado, no el recibido.
3. **Clientes inactivos.** El TPV y Apartados no dejan elegir un cliente inactivo para una
   operación nueva, y el servidor la rechaza con su `error_code` (API-10, B4). Cuentas por cobrar,
   filtros y reportes los siguen mostrando: un cliente inactivo puede tener saldo.
4. **Preferencias por usuario.** Fuera de la primera versión. Tema y tamaño de texto siguen
   guardados por dispositivo.
5. **Herencia de la configuración del TPV:** giro (valor inicial) → negocio → terminal. El
   negocio personaliza sin restricción; no hay nivel por sucursal ni por usuario. Columnas
   tipadas, sin JSON libre.
6. **Dónde vive la configuración:** módulo `Configuracion`. `Terminal` y `MetodoPago` están en
   Nucleo, así que no hace falta ninguna dependencia nueva entre módulos.
7. **Valores iniciales por giro:** en `backend/app/Modules/Configuracion/PerfilesGiro/*.php`,
   sección `tpv`, y llegan al frontend en la sesión. El frontend solo conoce perfiles
   operativos, nunca giros (ARQ-07).
8. **Estado de la venta en curso:** en un servicio en memoria. Sobrevive a la navegación dentro
   de la app, no a la recarga de la página.
9. **Cobro en un modal.** Cambiar los selectores de los e2e del TPV para el cobro en modal queda
   autorizado de antemano por PRO-01, solo en H5-5 y solo los selectores. Las aserciones de
   importes, folios e idempotencia no cambian.
10. **Documentos:** lo normativo va a estándares (UI-21 en adelante); esta especificación vive en
    `docs/`; los prompts de cada fase los escribe el integrador y no se versionan.

## 2. Contexto operativo existente

- **Estructura:** negocio (tenant) → sucursales → terminales. El usuario elige la terminal al
  iniciar sesión y queda fijada en la sesión de Laravel.
- **Caja:** cada terminal tiene como máximo una caja abierta, con su fondo, su libro de caja y
  su saldo teórico. Varias cajas pueden operar a la vez en una sucursal. La venta queda ligada a
  la caja de la terminal que cobra. El cierre remoto y el consolidado conservan la trazabilidad
  de cada caja (concesión multicaja).
- **Sesión y PIN:** el PIN desbloquea una sesión abierta y autoriza como supervisor (SEG-12). No
  reemplaza al login ni cambia de usuario. El servidor cierra la sesión por inactividad (de 5 a
  480 minutos, 30 por defecto); el bloqueo manual no suspende esa política.
- **Diseño:** el TPV muestra sucursal, terminal, estado de la caja y usuario. El saldo de la caja
  solo se muestra a quien tiene permiso para verlo. Al registrar la venta, el servidor vuelve a
  validar la caja; si hubo cierre remoto, la interfaz bloquea el cobro, conserva el carrito en
  memoria mientras la sesión siga viva y ofrece ir a Caja. Una venta nunca se pasa sola a otra
  caja.
- **Verificación:** dos terminales independientes; cierre remoto durante la cotización y durante
  el cobro; autorización de supervisor sin cambio de identidad; aislamiento por negocio; permisos.

## 3. Espacio de venta (Command Workspace)

- **Estructura:**
  - barra de acciones vertical y estrecha a la izquierda;
  - catálogo al centro;
  - carrito fijo a la derecha;
  - barra superior de contexto.

  La venta no muestra la barra lateral administrativa. El resto de las rutas, incluidas las
  demás del TPV, siguen en el shell administrativo (UI-21).
- **Colores:** la barra de acciones es oscura en ambos temas y usa los tokens
  `superficie-navegacion-*` de UI-21, los mismos de la barra lateral administrativa. La barra
  superior y las superficies siguen el tema activo.
- **Contenido:** búsqueda de producto como acción principal, categorías, selector de vista (solo
  las vistas que permita la configuración) y estado de la caja. Un pie de estado es opcional y no
  repite lo que ya está a la vista.
- **Escritorio:** el carrito ocupa una fracción del ancho con un mínimo legible. Orientativo:
  alrededor del 34 %, nunca menos de 340 px cuando haya espacio, ajustable por configuración
  entre el 28 % y el 44 %.
- **Pantallas estrechas:** se abandona la distribución en tres columnas. Catálogo y carrito se
  alternan como paneles; el total y el botón de cobrar siempre quedan visibles. Nada obliga a
  desplazarse en horizontal. Cada zona tiene su propio desplazamiento, y el foco vuelve a donde
  estaba al cambiar de panel. Ninguna acción crítica se oculta por el tamaño de la pantalla.
- **Dispositivos:** se valida a 375 px con el teclado virtual abierto, en tablet táctil y en
  escritorio. Los controles miden al menos 44 px dentro de `uiTactil` (UI-04).
- **Barra de acciones:** venta, consulta de precio, descuentos, devoluciones, historial, caja,
  bloqueo y «Más». Las ventas suspendidas solo aparecen cuando existan (H5-9). Cada acción se
  filtra por permiso, módulo y concesión del plan; ocultarla no equivale a autorizar, porque el
  servidor sigue siendo la autoridad.
- **Atajos:** F2 busca producto, F4 y F9 cobran y Esc cancela la línea en curso, como hoy. Un
  atajo nuevo necesita aprobación del responsable y una prueba de conflictos. No existe un Ctrl+K
  global y queda fuera de alcance.
- **Aceptación:** se puede ir a otra ruta y volver al TPV sin perder la venta en curso; foco
  visible; iconos con etiqueta accesible; uso completo con teclado; claro y oscuro; cinco
  paletas.

## 4. Perfiles operativos

Un perfil operativo es un conjunto de valores de presentación, no una rama de código por giro
(ARQ-07). Hay un solo motor de venta y de cotización. Cambiar de perfil no crea ni modifica
productos, atributos, categorías ni unidades.

| Perfil | Vista inicial | Densidad | Datos que destaca |
|---|---|---|---|
| Retail y moda | Cuadrícula | Cómoda | Imagen, nombre, precio, variantes (color, talla), existencia |
| Catálogo técnico | Lista | Compacta | SKU, nombre, marca, modelo y medida si existen, precio, unidad, existencia |
| Venta rápida | Express | Compacta | Escaneo, nombre, precio, captura inmediata |
| Venta por medida | Cuadrícula | Cómoda | Unidad, precio por unidad, cantidad decimal, existencia |
| Comercio general | Cuadrícula | Cómoda | Nombre, imagen, SKU, precio, existencia |

- **Valor inicial por giro:** cada archivo de `PerfilesGiro` declara en su sección `tpv` el
  perfil operativo con que arranca un negocio de ese giro (por ejemplo, abarrotes con venta
  rápida y ferretería con catálogo técnico). Ese valor llega en la sesión; el frontend nunca
  decide por el giro (`sin-texto-de-giro.spec.ts`). Venta por medida está disponible para
  cualquier giro. Son valores iniciales que el negocio cambia, no reglas comerciales.
- **Imagen:** los perfiles que muestran imagen dependen de B2. Mientras un producto no tenga
  imagen, la tarjeta se ve completa sin ella; no se dibuja un hueco vacío.
- **Atributos:** se definen una vez por negocio y se resuelven por variante. Se muestran solo los
  que la variante tiene; no se inventan ni se repiten valores.
- **Presentaciones:** las presentaciones con factor y código ya existen y se muestran cuando
  correspondan.
- **Selección:**
  - un producto simple se agrega directo si no hay nada que decidir;
  - si hay varias variantes o presentaciones, se abre el selector;
  - un código que identifica una variante o presentación concreta no vuelve a preguntar;
  - la cantidad decimal usa el input existente, con hasta 3 decimales según la unidad y el
    contrato.

  No se simula una báscula ni lotes.
- **Búsqueda y escaneo:** usan los servicios existentes y manejan carga, sin resultados, error y
  respuestas que llegan fuera de orden.
- **Cuadrícula:** reutiliza el listado de Productos de UI-09 (`q`, categoría, departamento, con
  existencia). El vendedor ya tiene `inventario.ver`.

## 5. Carrito

- **Estructura:**
  - encabezado fijo: cliente, lista de precios efectiva y acciones;
  - líneas con desplazamiento propio;
  - pie fijo: subtotal, descuentos, impuestos según la respuesta del servidor, total y cobrar.
- **Cada línea:** nombre, variante o presentación, cantidad con unidad, precio y total. La imagen
  es opcional. El detalle se puede expandir, y la edición y el borrado son accesibles. No se
  fusionan líneas con identidad comercial distinta; se respetan las reglas actuales de
  agrupación. Cantidades e importes usan los inputs y pipes existentes (UI-05).
- **Reutilización de `lineas-producto`:** se separa, sin cambiar su API pública, la búsqueda y
  selección de producto de la edición de líneas. Hoy lo usan cinco pantallas:
  - TPV (`venta.component`);
  - Apartados (`apartados-registro`);
  - Cotizaciones (`lineas-cotizacion`);
  - Devoluciones (`devoluciones-registro`);
  - recetas de Producción (`receta-form`).

  Las cinco deben seguir enviando el mismo payload. Gift cards no usa `lineas-producto`: su cobro
  usa `lineas-pago`. No se duplica el estado del carrito ni el motor de precios.
- **Estado de la venta:** `venta.component` orquesta hoy la venta. En H5-1 el estado pasa a un
  servicio en memoria de `modules/tpv` (decisión 8). Se extrae solo lo que el contrato y los tests
  de caracterización permitan.
- **Cliente y lista:** se conservan el selector de cliente y la cotización en el servidor. Al
  cambiar el cliente o la lista, se recotiza y se avisa del cambio antes de cobrar. El cupón se
  invalida al cambiar el carrito, como hoy.
- **Promociones, cupón y descuento:** van en un panel contextual. Las promociones automáticas no
  se eligen a mano. Un descuento que entra en el margen pide supervisor. Editar el precio de una
  línea solo es posible si ya existe esa capacidad con su permiso; no se crea un atajo para
  saltarse la autorización.
- **Estados del carrito:** vacío, cotizando, cotización vigente, error, existencia insuficiente,
  cambio de precio y autorización pendiente. Una respuesta vieja nunca sustituye a la cotización
  actual. Sin cotización válida no se puede cobrar. Descartar la venta pide confirmación según el
  riesgo; la interfaz no promete recuperar la venta después de recargar.
- **Aceptación:** los mismos importes y payloads que hoy para variantes, presentaciones,
  decimales, lista del cliente, cupón, descuento y promociones; teclado y foco sin saltos; tests
  de los cinco consumidores.

## 6. Cobro

- **Forma:** un modal, no un asistente por pasos. Muestra cliente, caja y terminal, total, pagos
  aplicados, pendiente, cambio y confirmación. Reutiliza `ui-modal`, `lineas-pago`,
  `ui-input-dinero`, `ui-totales` y `ui-btn-enviar`.
- **Métodos de pago:** salen del catálogo del negocio. El pago mixto es agregar varios pagos, no
  un método aparte. Antes de confirmar, cada pago se puede editar o quitar, y se sugiere el
  importe que falta.
- **Efectivo:** el recibido y el aplicado son distintos; el cambio es la diferencia y solo existe
  para efectivo. Con B3 ambos se guardan en `venta_pagos` y salen en el ticket y en la
  reimpresión. Tarjeta y transferencia no implican integración bancaria: se confirman como hoy.
- **Gift card y nota de crédito:** se capturan por código o folio, o se eligen de las del cliente.
  Muestran saldo, vigencia, importe aplicable y saldo que quedaría. Al previsualizar no se
  consume saldo; el servidor vuelve a validar saldo y vigencia al registrar, también ante
  operaciones concurrentes. Una nota con `fecha_expiracion` vencida se rechaza aunque su estado
  siga en `activa` (T9).
- **Pagos de otros módulos:** `venta_pagos` registra método e importe, y el corte suma esos
  pagos. Apartados y Devoluciones tienen sus propias tablas (`apartado_abono_pagos`,
  `devolucion_pagos`). Se puede reutilizar la presentación de los pagos, sin mezclar sus
  validaciones. Apartado y venta a plazos siguen en sus módulos en la primera entrega. La venta a
  crédito no está habilitada (H5-9).
- **Confirmación:**
  - idempotencia de API-07 (cabecera `Idempotency-Key`, `Aplicacion/Idempotencia`);
  - el botón queda deshabilitado mientras se envía (UI-18);
  - ante un resultado incierto, no se genera otra llave para la misma intención: se resuelve con
    el mecanismo existente.

  Caja, permisos, inventario y totales los valida el servidor.
- **Venta registrada:** folio, total, cambio, ver comprobante, imprimir o reimprimir, y nueva
  venta. Enter confirma solo cuando no interfiere con otro diálogo o con el foco. Un error de
  impresión nunca repite la venta.
- **Impresión:** `ImpresionService` y `ui-impreso` (`libs/ui/print`). Se imprime HTML en un
  iframe, en 58 u 80 mm o carta según lo que exista. La interfaz dice «Impresión solicitada» y
  nunca afirma que el ticket salió de la impresora. Impresión automática, copias y cierre
  automático son preferencias del configurador; el botón actual queda como respaldo. El driver
  de la impresora puede abrir el cajón al imprimir; la apertura manual del cajón no se muestra
  hasta que exista un adaptador para `PuertoCajon` (H5-9).

## 7. Flujos complementarios

- **Consulta de precio:** modal independiente con búsqueda y escaneo, variante o presentación,
  precio y unidad, lista efectiva del cliente y existencia si el usuario puede verla. No toca el
  carrito salvo que el usuario pulse Agregar. Con la concesión de mayoreo y el permiso
  `reglas_precio.ver`, muestra los escalones configurados para la variante. El precio
  cotizado sigue reflejando la lista efectiva, la presentación y las reglas aplicables.
- **Devoluciones y cambios:** siguen en `/devoluciones` (listado, nueva y registro), con folio
  exacto, selección de líneas y reembolso mixto. El acceso rápido desde el TPV puede llevar el
  folio si la ruta lo acepta; antes de agregar parámetros se revisa su contrato. Las reglas no se
  duplican.
- **Historial y reimpresión:** por las rutas existentes `/tpv/ventas` y su detalle.
- **Caja:** un panel contextual para ingresos y retiros, libro, resumen y acceso al cierre, según
  lo que existe y los permisos. Una maqueta no justifica operaciones financieras nuevas.
- **Bloqueo:** se reutiliza el bloqueo de sesión existente (`auth/bloqueo-sesion`) y su respuesta
  423. No cambia el usuario ni la caja, y respeta la expiración de la sesión.
- **Supervisor:** se reutiliza `AutorizacionSupervisorService` (`core/supervisor`), con un token
  de un solo uso ligado a la operación y el motivo cuando el contrato lo pide. El PIN no se
  guarda, y no se elevan permisos de forma permanente.
- **Futuro, ventas suspendidas (T4):** dejar una venta en espera, sin cobro y sin apartado. Se
  definirá en H5-9; la propuesta inicial es guardarla en el servidor, sin apartar inventario y con
  vencimiento al cerrar la caja. Hasta entonces no aparece ningún control.

## 8. Configuración y herencia

- **Niveles:** valor inicial del giro → negocio → terminal. Las preferencias locales que ya
  existen (`nv-tema`, `nv-tamano-texto`) se conservan por dispositivo. La paleta es solo del
  negocio (UI-01).
- **Lo que existe hoy:** `configuracion_tenant` guarda paleta, `perfil_giro`, políticas y
  módulos; `configuracion_seguridad`, la inactividad. La terminal no tiene configuración propia:
  solo nombre, sucursal y activo.
- **Almacenamiento (B1):** `configuracion_tpv_tenant` y `configuracion_tpv_terminal`, en el
  módulo `Configuracion`, con columnas tipadas. En la terminal, null significa «heredar» y false
  es un valor explícito. Sin JSON libre ni tablas de atributo-valor. Campos iniciales:
  - `perfil_operativo`;
  - `vista_catalogo` (cuadrícula, lista o express);
  - `densidad`;
  - `mostrar_imagenes`, `mostrar_sku` y `mostrar_existencias`;
  - `modo_tactil`;
  - `ancho_carrito`;
  - `formato_impresion`, `impresion_automatica` y `mostrar_confirmacion`;
  - `sonidos_activos`;
  - `metodo_pago_predeterminado_id`.

  Se validan rangos, valores permitidos, pertenencia al negocio y que el método de pago esté
  activo. Las listas ordenadas (atributos visibles, herramientas de la barra) van en tablas
  relacionadas; se distingue de forma explícita «heredar» de «lista vacía». Los atributos se
  referencian por id y se omiten los desactivados o borrados. Los nombres y el esquema definitivos
  los fija B1.
- **Resolución:**
  1. el valor inicial del perfil de giro da los valores por defecto;
  2. la configuración del negocio prevalece;
  3. la de la terminal prevalece solo donde no es null.

  Cambiar el valor inicial no borra en silencio lo que el negocio o la terminal ya cambiaron: se
  muestra una vista previa y se pide confirmación. Permisos y concesiones siempre prevalecen
  sobre la configuración. La configuración efectiva llega en `GET /sesion`.
- **Ancho del ticket (T7):** hoy vive en el navegador (`nv-ancho-ticket`). Se mantiene ahí hasta
  que exista la configuración de impresión; la migración y la precedencia se definen en H5-7 o
  antes si entran en B1. El ancho del carrito y el del ticket son cosas distintas.
  Actualización (Tren D, D26): la preferencia del navegador se retiró; todos los impresos usan
  `formato_impresion` de la terminal.
- **Configurador (H5-7):** secciones de perfil, catálogo, carrito, herramientas, cobro,
  impresión, apariencia y accesibilidad, y comportamiento.
  - Vista previa sin transacciones.
  - Selección y orden de atributos y herramientas; densidad, modo táctil y ancho dentro de sus
    límites.
  - Cada propiedad muestra de dónde sale su valor; se puede restaurar la herencia de una
    propiedad o de todas, y copiar la configuración entre terminales del mismo negocio.
  - No hay CSS libre ni arrastrar y soltar el diseño.
  - Un cambio de configuración no altera en silencio una venta en curso: se aplica en la
    siguiente venta o con un aviso.
- **Pruebas:** null frente a false; lista vacía explícita; aislamiento por negocio; permisos;
  valor inicial sin volver a sembrar datos; método de pago o atributo borrado; cambio de negocio;
  compatibilidad con las preferencias locales.

## 9. Componentes

Los nombres de código van en español con los prefijos existentes. La interfaz genérica sin
dominio vive en `libs/ui/*`, con su spec y su página en el catálogo visual (UI-14). La
orquestación de negocio vive en el feature del TPV, y el HTTP solo en `libs/domain` (ARQ-12). No
se crea una segunda biblioteca de componentes.

| Concepto | Base existente y acción |
|---|---|
| Espacio de venta | Layout propio de `/tpv/venta` (UI-21). El shell administrativo es `ui-shell` en `libs/ui/layout`, compuesto en `apps/pos/src/app/shell`; el espacio de venta no lo usa |
| Catálogo adaptable | Feature nuevo del TPV; piezas visuales genéricas en `libs/ui` solo si se reutilizan |
| Carrito | `lineas-producto`, `ui-lineas`, `ui-input-cantidad`, `selector-presentacion` |
| Cliente y lista | `EntidadSelectorComponent` con su `BuscadorEntidad`, `selector-lista-precio` |
| Cobro | `ui-modal`, `lineas-pago`, `ui-input-dinero`, `ui-totales`, `ui-btn-enviar` |
| Consulta de precio | `ui-input-codigo`, `ui-modal`, servicios del TPV |
| Supervisor y bloqueo | `AutorizacionSupervisorService` (`core/supervisor`), `bloqueo-sesion` (`auth`) |
| Caja | `ui-drawer` |
| Impresión | `ImpresionService`, `ui-impreso`, `PuertoCajon` (`libs/ui/print`) |
| Mensajes y estados | `ui-alert`, `ui-skeleton`, el toast y la confirmación de `libs/ui/feedback`; `ui-empty` de `libs/ui/data` |
| Configurador | `ui-registro` (UI-20), `ui-campo`, selectores; resolución de herencia en el backend |
| Modo táctil | `uiTactil` (`libs/ui/layout`): controles de al menos 44 px; ya lo usa `venta.component` |

- **Tokens:** `libs/ui/tokens/tokens.json` es la única fuente. El CSS y el TS se regeneran con
  `generate.mjs`; los archivos generados no se editan a mano. SCSS, Material y CDK, PrimeIcons y
  los pipes de formato; sin Tailwind ni colores literales (UI-01).
- **Responsivo y accesible:** dentro del componente (UI-04, UI-17).
- **Movimiento:** animaciones discretas; orientativo, de 100 a 180 ms. Se respeta
  `prefers-reduced-motion`.
- **Formularios dinámicos:** `dynamic-form` (`libs/ui-shared`) sigue existiendo, pero el
  configurador no lo usa: es un registro de UI-20.

## 10. Reglas de negocio y límites

- **Autoridad:** el backend decide precios, impuestos, existencias, promociones, descuentos,
  pagos, caja y permisos. Hay un solo motor de precios, `PricingService` (ARQ-05); el frontend no
  reproduce sus reglas.
- **Promociones:** porcentaje, monto fijo, NxM y paquete; alcance global, por categoría, producto
  o variante; vigencia, prioridad y combinación.
- **Cupones y listas:** los cupones siguen la política del negocio. Las listas de precios son por
  producto o variante y por cliente. Los escalones por cantidad se configuran por variante (TPV-B1 y TPV-B2).
- **Identidad:** la venta queda ligada a la caja de la terminal de la sesión. El servidor no
  confía en ids de negocio ni de terminal enviados por la interfaz. Los ids públicos son ULID en
  texto (DAT-08).
- **Supervisor:** autoriza una operación concreta con un token de un solo uso.
- **Saldos:** no se confunde el efectivo de la caja con el total de pagos por método. Gift card y
  nota de crédito validan saldo y vigencia al confirmar. Devoluciones y abonos mantienen sus
  módulos y tablas.
- **Futuro, crédito (T3):** `CrearDesdeVenta` (CxC desde una venta) existe con sus tests, pero
  ninguna ruta lo usa. Antes de integrarlo hay que decidir cliente obligatorio y activo, límite,
  deuda que computa, vencimiento, autorización y crédito parcial. La deuda no cuenta como dinero
  recibido, y hay que revisar el corte, que hoy suma `venta_pagos`. Venta a plazos es una
  extensión sobre una venta registrada; el apartado reserva según sus propias reglas. Suspender
  no es apartar ni dar crédito.
- **Lotes y caducidad:** no existen en productos; solo hay `lote` en insumos de Producción.
- **Cambios de reglas:** ninguna regla actual cambia sin decisión explícita, contrato y tests.

## 11. Fases

El orden y el reparto son los del plan aprobado. Cada fase tiene su prompt con worktree, rama,
pruebas y formato de reporte; ninguna empieza sin la aprobación de la anterior.

| Fase | Responsable | Entrega | Puerta de salida |
|---|---|---|---|
| H5-0 | Integrador | Esta especificación y UI-21 | PR de documentos aprobado |
| B1 | Codex | Configuración del TPV: tablas tipadas, sección `tpv` en cada perfil de giro, resolución por herencia, endpoints con permiso, configuración efectiva en la sesión, OpenAPI | Herencia null/false, aislamiento, permisos, método o atributo borrado, valor inicial sin volver a sembrar |
| B2 | Codex | Imágenes de producto: subida, almacenamiento configurable, tipo y tamaño, `imagen_url` en el Resource y campo en el registro de producto | Aislamiento, tamaño y tipo, reemplazo y borrado |
| B3 | Codex | Efectivo recibido y cambio en `venta_pagos`, `RegistrarVenta`, ticket y reimpresión | Corte sin cambios, pago mixto con efectivo, reimpresión |
| B4 | Codex | Clientes inactivos rechazados en venta y apartado (API-10); buscadores del TPV y Apartados solo con activos | Venta y apartado con cliente inactivo; CxC lo sigue encontrando |
| H5-1 | DS, tren A | Separar búsqueda y edición en `lineas-producto` sin cambiar su API; estado de la venta en un servicio en memoria; tests de caracterización primero | Cinco consumidores con payloads idénticos; ir a otra ruta y volver conserva la venta |
| H5-2 | DS, tren A | Espacio de venta con los tokens de UI-21 | F2, F4/F9 y Esc intactos; acciones filtradas; claro, oscuro y cinco paletas; 375, tablet y escritorio |
| H5-3 | DS, tren A (espera B1 y B2) | Catálogo en cuadrícula, lista y express con los cinco perfiles de la configuración efectiva | Sin texto de giro; variantes, presentaciones, decimales y escaneo intactos |
| H5-4 | DS, tren B | Carrito: encabezado, líneas, pie, recotización, panel de cupón, promociones y descuento | Paridad de importes; supervisor en el margen; sin cotización no se cobra |
| H5-5 | DS, tren B (espera B3) | Cobro en modal con efectivo recibido y cambio, gift card y nota de crédito | Idempotencia; doble clic sin duplicar; reimpresión sin nueva venta; «Impresión solicitada» |
| H5-6 | DS, tren B | Consulta de precio, accesos, panel de caja, bloqueo y supervisor | Cierre remoto bloquea el cobro y conserva el carrito; expiración respetada |
| H5-7 | DS (espera B1) | Configurador por negocio y por terminal | Permisos y aislamiento; un cambio no altera la venta en curso |
| H5-8 | DS | Ronda final: suite completa, e2e, accesibilidad, capturas Linux y matriz visual | CA-01 a CA-15 con evidencia |
| H5-9 | Por definir | Extensiones, una por una (sección 13) | Especificación y aprobación propias |

Cada fase conserva una ruta de vuelta atrás y no borra un componente mientras tenga
consumidores. En paralelo, el shell administrativo (I1–I7) usa los mismos tokens de UI-21.

## 12. Criterios de aceptación

Son objetivos de la entrega, no resultados de pruebas ya corridas. Las extensiones agregan los
suyos.

- [ ] **CA-01:** la sesión identifica negocio, sucursal, terminal y usuario; una caja por
  terminal; un cierre remoto impide registrar.
- [ ] **CA-02:** la venta tiene su propio layout sin afectar otras rutas, y se usa a 375 px con
  teclado, en tablet y en escritorio.
- [ ] **CA-03:** cinco perfiles y tres vistas sin condicionales por giro, con atributos reales y
  presentaciones.
- [ ] **CA-04:** la búsqueda (F2) y el escaneo resuelven variante y presentación; las cantidades
  respetan los límites del contrato.
- [ ] **CA-05:** el carrito recotiza en el servidor; cliente, lista, cupón, promociones y
  descuento conservan la paridad de importes.
- [ ] **CA-06:** los cinco consumidores de `lineas-producto` (TPV, Apartados, Cotizaciones,
  Devoluciones y recetas de Producción) pasan sus tests de regresión.
- [ ] **CA-07:** pagos con varios métodos, gift card y nota de crédito conservan su validación y
  el corte; el cambio es correcto y queda guardado.
- [ ] **CA-08:** F4/F9 y Esc se conservan; la idempotencia y el doble clic no duplican la venta.
- [ ] **CA-09:** el resultado muestra folio y cambio; la reimpresión no registra otra venta; la
  interfaz no afirma la impresión física.
- [ ] **CA-10:** las devoluciones siguen en su módulo; la consulta de precio no modifica el carrito
  sin acción explícita.
- [ ] **CA-11:** el PIN no cambia el usuario; la expiración y la autorización puntual se
  conservan.
- [ ] **CA-12:** la configuración tipada resuelve null, false y listas; aislamiento y permisos;
  paleta del negocio y tema local.
- [ ] **CA-13:** tokens, ambos temas, cinco paletas, foco, teclado, contraste, estados y catálogo
  visual.
- [ ] **CA-14:** el contrato OpenAPI se actualiza si cambia la API; lint, build, tests y e2e sin
  regresiones (ronda local de PRO-12).
- [ ] **CA-15:** las capacidades pendientes no aparecen como operativas, y sus límites quedan
  documentados en el reporte.

## 13. Pendientes y extensiones (H5-9)

| Pendiente | Qué hay que decidir antes | Hallazgo |
|---|---|---|
| Ventas suspendidas y recuperación | Modelo, permisos, concurrencia, vencimiento, auditoría, inventario | T4 |
| Venta a crédito desde el TPV | Cliente, límite, crédito parcial, vencimiento y corte; integrar `CrearDesdeVenta` | T3 |
| Bloqueo automático con PIN por inactividad | Minutos de bloqueo separados del cierre de sesión; qué pasa con la venta en curso | T6 |
| Cajón con adaptador ESC/POS | Adaptador de `PuertoCajon`, hardware real y permisos | — |
| Mayoreo por cantidad | Dónde vive el escalón y cómo convive con prioridad y combinación (`PricingService`, PRO-07) | T5 |
| Lotes y caducidad | Modelo y reglas de inventario | T2 |
| Buscador global (command palette) | Proyecto aparte; UI-21 le reserva el hueco | I2 |
| Ancho del ticket por terminal | Puede entrar en B1 si es sencillo. Hecho en TPV-D6 (D26) | T7 |
| Preferencias por usuario | Tema y tamaño de texto por usuario con respaldo local | T8 |
| Persistencia del carrito tras recargar | Alcance, privacidad, vencimiento y recuperación | — |
| Apartado y venta a plazos desde el cobro | Integración sin duplicar los módulos | — |
| Edición directa del precio | Verificar la capacidad y su autorización | — |
| Atajos nuevos | Mapa y conflictos | — |

## 14. Integración con la arquitectura

- **Frontend:** Angular standalone con Signals y RxJS, Nx, pnpm, SCSS, Material y CDK,
  PrimeIcons; sin Tailwind ni stores externos.
  - El TPV vive en `apps/pos/src/app/modules/tpv/` (`pages/venta`, `pages/caja`,
    `pages/ventas-list`, `pages/venta-detalle`, `lineas-producto`, `lineas-pago`,
    `selector-lista-precio` y `selector-presentacion`). Sus servicios HTTP están en
    `libs/domain/tpv`.
  - HTTP solo en `libs/domain` (ARQ-12, `http-solo-en-dominio.spec.ts`); límites de Nx
    (ARQ-11); entidades de otros módulos por `BuscadorEntidad` y su token.
  - Sanctum con cookies, XSRF e interceptores de autenticación y errores. Los errores se deciden
    por `error_code` con los helpers de `@nianva/ui-shared`, nunca por el mensaje.
  - El contrato sale de Scramble (`docs/api/openapi.json`) y genera los tipos y límites de
    `libs/api-contrato`; CI lo verifica. Los ids son ULID en texto (`ids-sin-number.spec.ts`).
- **Backend:** módulos en `backend/app/Modules/<Modulo>/` con migraciones, factories, DTOs,
  excepciones de negocio, controllers, FormRequests, Resources, modelos con `BelongsToTenant` y
  servicios. Los casos que cruzan módulos son Actions en `backend/app/Aplicacion/<Area>/`, dueñas
  de su transacción: se reutiliza `RegistrarVenta` y, en el futuro, `CrearDesdeVenta`. API en
  `/api/v1` con permiso por ruta (SEG-03) y auditoría en `config/auditoria.php`.
- **Dependencias:** la configuración del TPV en `Configuracion` no agrega dependencias entre
  módulos; se confirma con `DependenciasEntreModulosTest` antes de escribir código (CLAUDE.md
  §1).
- **Normativa que aplica:** `.claude/CLAUDE.md` y los estándares; en especial ARQ-05, ARQ-07,
  ARQ-11, ARQ-12, DAT-08, API-07, API-10, UI-01 a UI-21, SEG-03, SEG-12, PRO-01, PRO-08, PRO-11 y
  PRO-12. La línea base de UI-16 no sube; un conflicto con un lint se reporta, no se desactiva.

## 15. Pruebas

| Nivel | Casos |
|---|---|
| Vitest | Selección, catálogo, carrito, estados, pagos, resolución de configuración, foco y componentes |
| Playwright con backend real | `tpv`, `tpv-375-teclado`, `idempotencia-venta`, `multicaja`, `supervisor`, bloqueo de sesión e impresos |
| Regresión de consumidores | TPV, Apartados, Cotizaciones, Devoluciones y recetas de Producción |
| Visual | `catalogo-ui-e2e` con referencias Linux generadas en el contenedor de Playwright (PRO-12); cada diferencia se revisa, nunca se acepta en bloque |
| Accesibilidad | axe, teclado, foco, etiquetas, contraste, zoom y modo táctil |
| Backend | Feature, Aplicacion, Arquitectura, aislamiento, permisos y validaciones |
| Concurrencia (MySQL) | Cierre remoto, idempotencia, saldo de gift card y de nota de crédito |

- **Matriz visual representativa:**
  - cada perfil en claro y oscuro con la paleta Nianva en escritorio;
  - técnico y express a 375 px;
  - por medida y retail en tablet;
  - las cinco paletas en ambos temas por los tests de tokens, más capturas representativas;
  - tamaño de texto ampliado y tema del sistema.

  No se exige el producto cartesiano de todas las combinaciones.
- **Tests de arquitectura que deben seguir en verde:** `http-solo-en-dominio`,
  `ids-sin-number`, `sin-texto-de-giro`, límites de Nx y las reglas de lint propias.
- **Red:** se prueban fallos de red y respuestas fuera de orden.
- **Reporte:** cada fase reporta comando, resultado y bloqueos. Nada se da por probado sin
  correrlo.

## Anexo A. Correcciones respecto al borrador

| # | El borrador decía | Realidad verificada | Corrección |
|---|---|---|---|
| E1 | Gift cards es uno de los cinco consumidores de `lineas-producto` | Son TPV, Apartados, Cotizaciones, Devoluciones y recetas de Producción; Gift cards usa `lineas-pago` | Sección 5 y CA-06 |
| E2 | Retail y comercio general destacan la imagen | Ninguna pantalla captura `imagen_url` | Decisión 1 (B2); la tarjeta funciona sin imagen |
| E3 | Efectivo recibido y cambio | `venta_pagos` solo guarda método e importe | Decisión 2 (B3) |
| E4 | Valores iniciales por giro como datos provisionales en el frontend | ARQ-07 y `sin-texto-de-giro.spec.ts` lo prohíben | Sección `tpv` de `PerfilesGiro`, entregada en la sesión |
| E5 | Idempotencia con `IntentoOperacion` | No existe esa clase; la idempotencia es API-07: cabecera `Idempotency-Key` y `Aplicacion/Idempotencia` | Sección 6 |
| E6 | Bloqueo con `pantalla-bloqueo` | El componente es `bloqueo-sesion` (`apps/pos/src/app/auth`) | Secciones 7 y 9 |

## Anexo B. Lo que el borrador dejó por verificar

- **`ui-tactil`:** existe como la directiva de contenedor `uiTactil` en `libs/ui/layout`. Lleva a
  44 px los botones y controles proyectados (UI-04, WCAG 2.5.5), y ya la usa
  `venta.component`. El espacio de venta la conserva.
- **Shell vigente:** son dos piezas que se complementan, no compiten. `ui-shell`
  (`libs/ui/layout`) es el marco genérico: menú, encabezado, acciones, contenido y panel en
  pantalla angosta. `apps/pos/src/app/shell/shell-layout` lo llena con `nucleo-sidebar`,
  `nucleo-breadcrumb`, `nucleo-menu-usuario` y los avisos de licencia. Hoy `/tpv/venta` está
  dentro de ese shell; H5-2 le da su propio layout (UI-21).
- **`dynamic-form`:** existe en `libs/ui-shared` y hoy lo usa una pantalla de autenticación
  (`forgot-password`). No se extiende para el TPV.
- **Tokens de la barra lateral:** hoy `nucleo-sidebar` usa los tokens semánticos generales
  (`superficie`, `texto`, `acento`…), así que su color sigue al tema. Los tokens
  `superficie-navegacion-*` de UI-21 son nuevos.
