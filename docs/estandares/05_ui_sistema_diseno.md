# 05. Interfaz y sistema de diseño (UI)

> Aprobado el 2026-10-30. Formato: **Regla** · **Por qué** · **Verifica** · **Desde**.

**Principio:** en Lite, el estándar visual era un documento más un escáner que contaba
violaciones, y aun así hubo que pulir 40 pantallas una por una (L-22). Aquí la regla se cumple
**por construcción**: la pantalla usa componentes que ya resuelven el color, el tema, la
responsividad, el formato y las acciones. Si una pantalla necesita CSS propio para verse bien,
el componente está incompleto y se arregla el componente.

## Librerías (`frontend/libs/ui/*`)

| Lib | Contenido |
|---|---|
| `ui/tokens` | Una sola fuente (JSON) de la que salen las variables CSS, el preset de PrimeNG y los breakpoints. Tokens semánticos y temas claro y oscuro |
| `ui/format` | Pipes `dinero`, `cantidad` (con unidad), `fecha`, `fechaHora`, `porcentaje`, según la configuración regional del tenant |
| `ui/layout` | Shell responsivo, `ui-page-header`, `ui-page`, `ui-form-actions`, `ui-section` |
| `ui/actions` | `ui-btn-crear`, `ui-btn-exportar`, `ui-row-actions` (con menú ⋮ y motivo de deshabilitado) |
| `ui/data` | `ui-tabla` con columnas tipadas (`texto`, `principal`, `dinero`, `cantidad`, `fecha`, `estado`, `acciones`), fila inactiva, estado vacío, `ui-filter-bar` y "Mostrando…" |
| `ui/feedback` | Registro global estado → tono, `ui-badge`, toast único, `confirm`, `ui-kpi`, `ui-empty` |
| `ui/overlays` | `ui-modal` y `ui-drawer` de detalle |
| `ui/forms` | `ui-input-dinero`, `ui-input-cantidad`, `ui-input-password`, `ui-input-pin`, `ui-select-filtro`, mensajes de error por `error_code` |
| `ui/print` | Plantillas de ticket de 58/80 mm, carta y etiquetas, sin tema |
| `ui/report` | Plantilla de reporte: filtros, KPI, gráfica y detalle paginado |

Las libs actuales `libs/design-tokens` y `libs/ui-shared` se reemplazan; sus piezas útiles se
mueven a la lib nueva que corresponda.

## Lenguaje visual V1

- Controles de 36–40 px de alto: `--nv-control-alto` (2.5rem) y `--nv-control-alto-compacto` (2.25rem).
- Radios: `--nv-radius-lg` para controles y `--nv-radius-xl` para contenedores.
- Separaciones: 8–12 px entre controles del mismo bloque, 16 px entre bloques y 20–24 px de padding de página.
- Tipografía: 13–14 px base, 15–16 px para títulos de panel y `--nv-font-size-3xl`/`--nv-font-size-4xl` para títulos de página y totales.
- Tema oscuro neutro D4: fondo `#17151f`, superficie `#211e2b`, cabecera de tabla `#2c2838`, borde `#393344`, texto `#f0edf5`, texto suave `#ada5b9` y primario `#a78bfa`; el violeta queda para interacción, selección y foco.
- Estados: círculo de color de 6–8 px + texto, sin fondo; el tono sale del registro global.

## Reglas

### UI-01 · Solo tokens
- **Regla:**
  - color, espacio, radio, sombra, tipografía y z-index salen de tokens semánticos
    (`--color-texto`, `--color-fondo-tarjeta`, `--color-peligro-texto`, `--espacio-3`…);
  - prohibidos los colores literales (`#`, `rgb(`, `hsl(`, nombres CSS) fuera de `ui/tokens`;
  - prohibidas las clases utilitarias de color fijo (`bg-white`, `text-black`);
  - cada color de marca o semántico que se usa como texto tiene su variante `-texto`, con
    contraste de al menos 4.5:1 en ambos temas (por ejemplo, el amarillo y el naranja como
    texto).
  - **paletas por negocio** (desde UI-19 H1b):
    - el negocio elige una de las paletas predefinidas de `tokens.json` (`palettes`: nianva,
      océano, bosque, terracota y grafito) en Configuración > Empresa. No hay color libre;
    - una paleta solo redefine los tokens de marca (primario y sus variantes). Los semánticos
      (éxito, advertencia, peligro, info) no cambian con la paleta;
    - cada paleta cumple los contrastes de esta regla en claro y oscuro antes de agregarse;
    - las pantallas y componentes usan los tokens semánticos y nunca nombran una paleta ni un
      color de una paleta concreta: lo que se ve bien en Nianva debe verse bien en todas.
- **Por qué:**
  - 170 violaciones de colores fijos en Lite, y modo oscuro parchado (L-22);
  - con paletas por negocio, un color de marca fijo en una pantalla rompe las otras cuatro.
- **Verifica:**
  - stylelint (`color-no-hex`, `declaration-property-value-disallowed-list`) y una regla de
    ESLint en plantillas, bloqueantes;
  - un test que calcula el contraste de cada par texto/fondo de los tokens en ambos temas;
  - `tokens-paletas.spec.ts`: el contraste de cada paleta en ambos temas.
- **Desde:** Fase 2; las paletas, desde UI-19 H1b (2026-12).

### UI-02 · Componentes, no fragmentos
- **Regla:**
  - todo patrón repetido (encabezado, tabla, filtros, acciones por fila, KPI, panel de
    detalle) es un componente standalone con `input()`/`output()` tipados;
  - un componente no lee ni escribe estado de su padre fuera de sus inputs y outputs;
  - prohibido manipular el DOM a mano (`document.querySelector`, listeners globales) en
    `feature/*`.
- **Por qué:**
  - en Lite, un parcial pisó la variable `$items` de la vista (L-19);
  - un script corría antes de que existiera el DOM (L-16).
- **Verifica:** ESLint (`no-restricted-globals: document` en `feature/**`) y ARQ-11.
- **Desde:** Fase 2.

### UI-03 · Claro y oscuro desde el inicio
- **Regla:**
  - todo componente y pantalla funciona en ambos temas sin CSS adicional;
  - el tema se elige por preferencia del usuario, con el sistema operativo como valor por
    defecto, y se aplica con la clase `.nv-tema-oscuro` en `<html>` (antes decía "un
    atributo"; se corrigió al cierre de la Fase 2 porque tokens y catálogo ya dependían de la
    clase);
  - los impresos no tienen tema (UI-12).
- **Por qué:** en Lite, el modo oscuro se agregó al final y obligó a revisar cada vista.
- **Verifica:** el catálogo visual (UI-14) con capturas en ambos temas, y una prueba de
  regresión visual (Playwright) de cada componente en los dos.
- **Desde:** Fase 2.

### UI-04 · Responsivo en el componente
- **Regla:**
  - breakpoints únicos, definidos en tokens (`sm` 576, `md` 768, `lg` 992, `xl` 1200);
  - el shell, las tablas (que se convierten en tarjetas o en scroll con la columna principal
    fija), los formularios (en una columna en `sm`), los modales (a pantalla completa en `sm`)
    y el drawer (a ancho completo en `sm`) resuelven su propia responsividad;
  - una pantalla no declara `@media`;
  - el TPV tiene diseño táctil y de escritorio dentro del mismo componente.
- **Por qué:** en Lite, cada vista agregó sus propios ajustes para celular.
- **Verifica:**
  - stylelint (sin `@media` en `apps/**` ni `feature/**`);
  - el catálogo visual a 375, 768 y 1280 px;
  - un e2e del flujo de venta a 375 px.
- **Desde:** Fase 2.

### UI-05 · Formato solo por pipes
- **Regla:**
  - dinero, cantidades, fechas y porcentajes se muestran solo con los pipes de `ui/format`, o
    con las columnas tipadas de `ui-tabla`, que los usan;
  - toda cantidad lleva su unidad ("1 pza", "0.5 kg"), y el cero va solo;
  - nunca se muestra el valor crudo ("1.000", "1250.5");
  - números alineados a la derecha con `tabular-nums`;
  - los negativos usan el tono de peligro.
- **Por qué:** en Lite aparecían cantidades crudas (L-23); Pro muestra montos sin formato (C10).
- **Verifica:** una regla de ESLint de plantilla (una interpolación de una propiedad llamada
  `*precio*|*monto*|*total*|*cantidad*|*stock*` sin pipe → error) y tests de los pipes.
- **Desde:** Fase 2.

### UI-06 · Estados con un registro global
- **Regla:**
  - un solo registro `estado → { etiqueta, tono, icono }` por entidad (venta, apartado,
    devolución, corte, compra), en `ui/feedback`;
  - `ui-badge` y la columna `estado` lo usan;
  - como máximo un badge de estado por fila;
  - el estado "normal" (venta completada, compra activa) no lleva badge;
  - **apariencia V1 (D2):** círculo de color de 6–8 px + texto de 13–14 px, peso 500, sin fondo, borde ni sombra; `etiquetaInformativa` conserva el mismo tratamiento;
  - activo e inactivo no ocupan columna: la fila inactiva se atenúa y lleva "Inactivo" junto al
    nombre.
- **Por qué:** en Lite, el mismo estado se veía distinto en cada módulo hasta que se fijó la
  tabla de `estandar_ui.md` §5 y §6.2.
- **Verifica:** un test de que cada valor del enum del backend tiene una entrada en el registro
  (contrato OpenAPI contra el registro).
- **Desde:** Fase 2.

### UI-07 · Acciones
- **Regla:**
  - en la página: una sola acción primaria; el botón de crear es `ui-btn-crear` ("Nuevo
    &lt;objeto&gt;"), y el de exportar, `ui-btn-exportar` ("Exportar");
  - por fila: `ui-row-actions`, solo con icono, `title` y `aria-label` obligatorios, en el
    orden Ver, Editar, propias, Estado y Eliminar o Anular;
  - con más de tres acciones, menú ⋮;
  - una acción no disponible se muestra deshabilitada con su motivo visible;
  - el orden, los iconos y los tonos los fija el componente a partir de un tipo de acción
    (`'ver' | 'editar' | 'imprimir' | 'historial' | 'estado' | 'eliminar' | 'anular' | 'custom'`).
- **Por qué:** son las reglas de `estandar_ui.md` §3 de Lite, que costaron tres tandas de
  ajustes.
- **Verifica:** el componente no acepta texto en las acciones por fila (por tipado) y un test de
  orden.
- **Desde:** Fase 2.

### UI-08 · Un módulo, un nombre
- **Regla:**
  - cada pantalla tiene una entrada en el registro de navegación (`ruta`, `nombre`, `icono`,
    `permiso`, `feature`);
  - el menú, el título (`ui-page-header`), el título del navegador y los botones o tarjetas que
    llevan a la pantalla toman el nombre de ahí;
  - mayúscula solo al inicio y sin "Gestión de".
- **Por qué:** la misma pantalla tenía nombres distintos en Lite (L-28).
- **Verifica:** un test de que toda ruta con componente tiene una entrada en el registro y de que
  `ui-page-header` no recibe un título literal.
- **Desde:** Fase 2.

### UI-09 · Plantilla de pantalla de listado
- **Regla:** todo listado sigue la misma composición:

  ```
  ui-page-header (icono, nombre, subtítulo, acciones)
  ui-filter-bar (filtros con valor por defecto, Limpiar, "Mostrando…")
  ui-tabla (columna principal + dato de apoyo, descriptivos en texto, acciones)
  ui-empty (cuando no hay resultados)
  ```

  - el detalle se abre en `ui-drawer`, desde el botón Ver, nunca al hacer clic en la fila;
  - el drawer queda como vista rápida desde el listado; el registro completo se abre en `/:id`
    con la plantilla de registro (UI-20);
  - crear o editar algo corto se hace en `ui-modal`; algo largo, en una página propia;
  - toda entidad raíz tiene sus rutas `/modulo`, `/modulo/nuevo` y `/modulo/:id` (se hereda de
    `.claude/CLAUDE.md` §4).
  - **filtros** (desde H6, 2026-12):
    - se arman solo con las piezas de `libs/ui/data`: `ui-filtro-busqueda`,
      `ui-filtro-seleccion`, `ui-filtro-relacion`, `ui-filtro-rango` y `ui-filtro-orden`, dentro
      de `ui-filter-bar`. No se arman filtros a mano;
    - una sola búsqueda (`q`) que cubre el nombre y el identificador del registro (código, SKU,
      folio, número). La etiqueta dice qué busca: «Buscar por nombre o código»;
    - **estado por defecto:**
      - maestros con `activo`: «Solo activos», con «Solo inactivos» y «Todos»;
      - documentos: «Todos», salvo las cuentas por cobrar y por pagar, que abren en
        «Pendientes»;
    - **orden:** un selector «Ordenar por» con «Más recientes» y «Más antiguos», además de los
      encabezados ordenables. Por defecto, maestros por nombre A–Z y documentos por más
      recientes;
    - **relaciones** (categoría, cliente, proveedor, sucursal…): con un selector que busca, nunca
      con texto libre;
    - **rangos:** de fecha en documentos, y de importe donde tenga sentido (total, saldo,
      precio);
    - **sucursal:** se ofrece solo a quien tiene `sucursales.todas` (SEG-02);
    - **resumen y URL:** la barra muestra lo aplicado («Mostrando: …») con «Limpiar», a partir de
      `meta.filtros_aplicados` (API-06). Los filtros viven en la URL con `FiltrosUrlService`:
      sobreviven al regresar del detalle y se pueden compartir;
    - **a 390 px:** los filtros secundarios se pliegan detrás de «Filtros (n)», y la búsqueda y
      el estado quedan a la vista;
    - **respuestas viejas:** la pantalla descarta las que llegan tarde (`Subject` + `switchMap`),
      para que el resumen y las filas coincidan siempre.
- **Por qué:**
  - en Lite se fijó Productos como modelo y se copió a mano en las demás pantallas;
  - en la revisión de UI-19 (H6) cada listado filtraba distinto: unos con texto libre, otros sin
    estado por defecto, y ninguno conservaba los filtros al volver del detalle.
- **Verifica:**
  - el generador de Nx `ui-listado` crea la pantalla con esa estructura, y la revisión del PR
    la exige;
  - el generador incluye la barra con búsqueda, estado y orden, y los filtros en la URL (desde
    H6d);
  - la página `/filtros` del catálogo visual muestra cada pieza.
- **Desde:** Fase 2; los filtros, desde UI-19 H6 (2026-12).

### UI-10 · Plantilla de reporte
- **Regla:**
  - todo reporte usa `ui/report`: filtros (rango de fechas, sucursal, más los propios del
    reporte), fila de KPI, gráfica opcional, detalle paginado con totales por columna y
    Exportar;
  - las cifras salen de la capa de métricas (ARQ-09);
  - la gráfica usa los colores de los tokens y se ajusta al tema.
- **Por qué:** siete reportes con siete maquetaciones en Lite, hasta que se hizo una plantilla
  común (L-21).
- **Verifica:** el generador `ui-reporte` y un test de que cada reporte declara sus métricas.
- **Desde:** Fase 6. El componente se crea en la Fase 2.

### UI-11 · Formularios
- **Regla:**
  - los campos obligatorios llevan `*` y `required`;
  - los límites (`maxlength`, `min`, `max`, decimales) vienen del contrato OpenAPI;
  - los errores del servidor (`errors.campo`) se pintan solos en el campo por `ui/forms`;
  - dinero y cantidad usan sus inputs (con `inputmode` correcto y sin aceptar más decimales que
    la columna);
  - contraseña con botón de ojo; PIN de 4 a 6 dígitos (según el tenant) con `ui-input-pin`,
    un solo teclado para el desbloqueo y la autorización de supervisor, con teclado físico y
    modo táctil, sin `<input type="password">` para que el navegador no lo autocomplete
    (SEG-12);
  - un select de filtro con "Todas" empieza con un placeholder vacío;
  - Guardar y Cancelar van en `ui-form-actions`.
- **Por qué:** son las reglas de `estandar_ui.md` §7 de Lite, aplicadas por componente.
- **Verifica:** tests de los inputs y un test de que un 422 marca el campo.
- **Desde:** Fase 2.

### UI-12 · Impresos
- **Regla:**
  - tickets (58 y 80 mm), recibos, estado de cuenta, etiquetas y documentos de carta salen de
    `ui/print`, con un solo encabezado y pie: empresa, la **sucursal del documento**, folio,
    fecha y usuario;
  - se generan desde la foto del documento (DAT-03), nunca recalculando;
  - van en blanco y negro, sin tema, con fuente del sistema y sin dependencias de red;
  - se prueban en la impresora térmica real antes de cerrar un cambio.
- **Por qué:**
  - en Lite, los cuatro tickets copiaban su CSS y ya habían divergido;
  - el encabezado mostraba la sucursal de la sesión o su nombre interno (L-14).
- **Verifica:** un test de que la plantilla usa los datos del documento (sucursal A impresa
  desde una sesión de la sucursal B → dice A) y regresión visual de los tres anchos.
- **Desde:** Fase 4.

### UI-13 · Mensajes
- **Regla:**
  - el resultado de una acción produce **un** toast, emitido por el interceptor o por el
    servicio de `ui/feedback`, nunca toast y alerta a la vez;
  - una acción destructiva pide confirmación con `confirm`, con el botón en el tono de peligro;
  - un aviso fijo en la página usa `ui-alert`;
  - un error técnico muestra el `message` y el `correlation_id` (SEG-11);
  - **DR6:** se conservan `ToastService` y `ConfirmDialogService` sobre Material, con el estilo de tokens; no se adopta una biblioteca externa de alertas.
- **Por qué:** en Lite había mensajes duplicados (toast más alerta) para un mismo resultado.
- **Verifica:** un test del interceptor (una respuesta con error → un toast).
- **Desde:** Fase 2.

### UI-14 · Catálogo visual
- **Regla:**
  - `apps/catalogo-ui` muestra cada componente con sus variantes en claro, en oscuro y a 375, 768
    y 1280 px;
  - un componente nuevo o modificado no se usa en pantallas hasta que el responsable lo
    revisa en el catálogo.
- **Por qué:** en Lite, cada componente se validó en la pantalla donde apareció primero, y luego
  falló en otras.
- **Verifica:** el PR incluye capturas del catálogo y la regresión visual de Playwright.
- **Desde:** Fase 2.

### UI-15 · Texto generado siempre por interpolación
- **Regla:**
  - todo texto que viene de datos (nombres, notas, cupones, atributos) se muestra por
    interpolación de Angular;
  - las celdas y los resultados de búsqueda se arman con plantillas, nunca concatenando HTML
    (complementa SEG-04).
- **Por qué:** XSS en el TPV de Lite (L-01).
- **Verifica:** SEG-04.
- **Desde:** Fase 2.

### UI-16 · CSS por pantalla en una línea base que solo baja
- **Regla:**
  - una pantalla no tiene `.scss` propio, salvo layout puntual (una cuadrícula particular) y
    sin colores, tipografía ni `@media`;
  - los archivos de estilo de `apps/**` y `feature/**` se cuentan en una línea base que solo
    puede bajar.
- **Por qué:** Pro tiene 111 SCSS por vista (C10); la línea base de Lite funcionó para frenar la
  deuda.
- **Verifica:** un script en CI que compara el conteo con `ui-baseline.json`; subirlo falla, y
  regenerar el archivo requiere aprobación del responsable (PRO-03).
- **Desde:** Fase 2.

### UI-17 · Accesibilidad mínima
- **Regla:**
  - el foco es visible;
  - todo botón de solo icono tiene `aria-label`;
  - el contraste es AA;
  - el TPV se opera por completo con teclado (búsqueda, cantidad, cobro, atajos documentados en
    pantalla).
- **Por qué:** en la caja se trabaja con teclado y escáner, y el mouse es lento.
- **Verifica:** axe en los e2e del catálogo y del TPV, y un e2e de una venta completa solo con
  teclado.
- **Desde:** Fase 2; el TPV, en la Fase 4.

### UI-18 · Estados de carga
- **Regla:**
  - la primera carga de una página, listado, detalle o formulario muestra un skeleton con la
    forma del contenido (`ui-skeleton`, o el estado de carga de `ui-page` y `ui-tabla`), nunca
    un texto "Cargando…" suelto;
  - un área que se genera (un QR, un reporte, una gráfica) muestra su propio skeleton;
  - mientras se envía una acción, su botón muestra un indicador y queda deshabilitado, sin
    doble envío (se complementa con API-07);
  - el indicador aparece después de un umbral corto, para no parpadear en respuestas rápidas;
  - si la carga falla, se muestra el error con una acción "Reintentar".
- **Por qué:**
  - hay 35 textos "Cargando…" distintos y 22 vistas de detalle sin forma mientras cargan;
  - el QR de la configuración del 2FA aparece de golpe después de un texto plano.
- **Verifica:**
  - una regla de lint que prohíbe texto "Cargando" o "Generando" literal en plantillas;
  - `ui-skeleton` con sus tests;
  - estados de carga y de error de cada componente en el catálogo visual (UI-14).
- **Desde:** Fase 2.

### UI-19 · Maquetación de página
- **Regla:**
  - `ui-page` fija la maquetación según la forma de la pantalla (listado, detalle,
    formulario, reporte o tablero); una pantalla no declara su propio ancho, margen ni
    alineación (`max-width`, `width` fijo, `margin: 0 auto`);
  - listados, reportes y tableros usan todo el ancho del área de contenido;
  - formularios y detalles se acomodan en una rejilla: dos columnas desde `lg` y una en
    `md` o menos, con cada bloque en un `ui-section` y las acciones al pie en
    `ui-form-actions`; un campo o bloque ancho (notas, tablas de líneas) ocupa las dos;
  - el contenido nunca queda pegado a un lado con media pantalla vacía: si una forma tiene
    ancho máximo, sale de un token y se centra;
  - anchos, márgenes y separaciones salen de los tokens (UI-01);
  - tienen maquetación propia, fuera de esta regla: el TPV (Fase 4), las pantallas de
    autenticación y los impresos (UI-12).
- **Por qué:** al cerrar la Fase 2, 13 pantallas fijaban su propio `max-width` y los
  formularios y detalles quedaban a la izquierda, con media pantalla vacía a partir de
  1280 px. La revisión del responsable (2026-11-14) pidió un mismo diseño en todas, con
  Nianva POS Ropa como referencia.
- **Verifica:**
  - stylelint prohíbe `max-width` y anchos fijos en `apps/**`, salvo las excepciones de la
    regla;
  - el catálogo visual (UI-14) muestra cada forma de `ui-page` a 768, 1280 y 1920 px;
  - la regresión visual de Playwright compara esas capturas.
- **Desde:** la revisión visual y optimización de UX/UI al terminar la Fase 6.

### UI-20 · Plantilla de registro
- **Regla:**
  - todo registro usa `ui-registro` y tiene una sola pantalla: `/:id` abre en modo lectura con
    Editar y `/nuevo` usa la misma plantilla en modo edición. El detalle y el formulario no se
    duplican; el drawer de UI-09 queda solo como vista rápida desde el listado;
  - hay dos variantes:
    - **maestro** (producto, cliente, proveedor, sucursal, usuario, terminal…): cabecera; campos
      principales en `ui-section` dentro de la rejilla de dos columnas de UI-19; lo secundario
      en pestañas (`nucleo-record-tabs`);
    - **documento** (venta, cotización, apartado, devolución, pedido, producción…): cabecera con
      tercero, fecha, sucursal, folio y estado; datos editables de cabecera en la rejilla de dos
      columnas desde `lg`; líneas a todo el ancho; totales a la derecha desde `lg`; acciones al
      pie;
  - `/nuevo` usa `ui-registro` con `[nuevo]="true"`: oculta el hueco de pestañas y las acciones
    extra, y la cabecera va sin folio, estado ni metadatos de un registro guardado. Las
    pestañas aparecen solo en un registro guardado;
  - la cabecera del registro reemplaza a `ui-page-header` y al `<h2>` suelto; usa
    `ui-registro-cabecera`;
  - las líneas de un documento usan `ui-lineas`; los totales, `ui-totales`; las acciones van
    siempre en `ui-form-actions`: en lectura, Editar (solo si se puede editar); en edición,
    Guardar con `ui-btn-enviar` y Cancelar;
  - las piezas usan solo tokens, resuelven lo angosto con `PantallaService` (UI-04), son
    accesibles (UI-17) y tienen estados de carga y error (UI-18);
  - una pantalla de registro no arma su propio `ui-page-header` + `<h2>`, ni su tabla de líneas o
    panel de totales.
- **Por qué:** unas 48 pantallas combinaban `ui-page`, `ui-section`, `ui-campo` y
  `ui-form-actions` de formas distintas, con cabeceras duplicadas, totales sueltos y líneas
  anidadas; en Lite cada formulario era un diseño nuevo.
- **Verifica:** el generador `ui-registro` y el test de arquitectura que impide maquetar un
  registro por fuera de la plantilla (los implementa H7b). Test:
  `frontend/apps/pos/src/app/modules/registro-arquitectura.spec.ts`; generador:
  `frontend/tools/generadores/ui-registro`.
- **Desde:** revisión visual UI-19.

### UI-21 · Shell y navegación
- **Regla:**
  - la app tiene dos marcos y solo dos:
    - el **shell administrativo**: `ui-shell` (`libs/ui/layout`), compuesto en
      `apps/pos/src/app/shell` con la barra lateral, las migas, el menú de usuario y los avisos
      de licencia. Lo usan todas las rutas con menú, también las del TPV que no son la venta
      (`/tpv/ventas`, su detalle y la caja);
    - el **espacio de venta** (`/tpv/venta`): maquetación propia, fuera de UI-19. Lleva barra de
      acciones vertical, catálogo al centro, carrito fijo a la derecha y barra superior de
      contexto, sin la barra lateral administrativa. No reemplaza al shell en ninguna otra ruta;
  - una pantalla no arma su propia barra lateral ni su propia barra superior;
  - **superficies de navegación:** la barra lateral administrativa y la barra de acciones del
    TPV usan los mismos tokens `superficie-navegacion-*` (fondo, texto, texto suave, borde,
    fondo y texto del activo, fondo al pasar el puntero y foco), definidos en `tokens.json`
    para claro y oscuro:
    - son oscuras en ambos temas;
    - el estado activo sale del primario de la paleta del negocio (UI-01); el fondo y el texto
      no cambian con la paleta;
    - cada par texto/fondo cumple AA en las cinco paletas y en ambos temas;
  - **barra superior**, en tres zonas:
    - izquierda: las migas (shell) o el título del espacio (TPV);
    - centro: un hueco reservado para el buscador global (command palette). Mientras no exista,
      el hueco queda vacío: no se muestra un campo, un «Ctrl K» ni una campana que no hagan
      nada;
    - derecha: contexto y usuario. En el TPV, sucursal, terminal, estado de la caja y usuario;
      en el shell, el menú de usuario;
  - **opciones de navegación:** icono y texto; con la barra colapsada, solo el icono, con
    `aria-label` y tooltip. Se filtran por permiso, módulo y concesión del plan. Ocultar una
    opción no la autoriza: el servidor sigue siendo la autoridad (SEG-03);
  - **responsivo (UI-04):** por debajo de `md`, la barra lateral es un panel que se abre con el
    botón de menú, como hoy en `ui-shell`. En el TPV, catálogo y carrito pasan a paneles; el
    total y el botón de cobrar quedan siempre visibles y no hay desplazamiento horizontal;
  - **atajos:** el TPV conserva F2 (buscar producto), F4 y F9 (cobrar) y Esc (cancelar la
    línea). Un atajo nuevo necesita aprobación del responsable y una prueba de conflictos.
- **Por qué:** la propuesta del shell administrativo (Inicio, I1 a I7) y la del TPV adaptativo
  (H5) piden una barra oscura cada una. Si cada una define sus colores, quedan dos oscuros
  distintos y diez combinaciones de paleta y tema que revisar dos veces. Además, el buscador
  global y las notificaciones aún no existen, y un control que no hace nada confunde al cajero.
  La especificación completa está en `docs/ESPECIFICACION_TPV_ADAPTATIVO.md`.
- **Verifica** (lo implementa la primera fase que agregue los tokens: H5-2 o la del shell
  administrativo):
  - el test de contraste de tokens y `tokens-paletas.spec.ts` cubren los pares
    `superficie-navegacion-*` en las cinco paletas y en ambos temas;
  - el catálogo visual (UI-14) muestra el shell y la barra de acciones del TPV a 375, 768 y
    1280 px, en claro y oscuro;
  - el e2e de venta a 375 px (UI-04) y los de atajos del TPV;
  - stylelint: sin colores literales en la barra lateral ni en el espacio de venta.
- **Desde:** UI19-H5 (H5-2, espacio de venta) y la ronda del shell administrativo (I1 a I7).

### UI-22 · Indicadores y tablero
- **Regla:**
  - un indicador (`ui-kpi`) muestra un valor del servidor con su formato (UI-05) y, si el
    servidor los da, su comparación y su serie. El frontend no calcula comparaciones ni inventa
    series;
  - **comparación:**
    - los indicadores del día se comparan con el mismo día de la semana anterior; los del mes,
      con el mismo tramo del mes anterior (del día 1 al mismo número de día). La etiqueta dice
      contra qué se compara («vs. martes 1 dic», «vs. 1–5 nov»);
    - la flecha y el color salen del signo y de si subir es bueno para ese indicador (ventas sí,
      gastos no). El color nunca es el único medio: el texto dice «+12 %», «−3 %» o «sin cambio»;
    - con base 0 (0 frente a 0, o un valor frente a 0) no se muestra un porcentaje: se muestra
      «sin cambio» o «nuevo», o nada;
  - **minigráfica:** solo con datos reales del periodo. Sin datos no se dibuja una línea de
    relleno. Tiene texto alternativo con el rango (mínimo y máximo);
  - **gráfica con selector de periodo** (7 días, 30 días, 12 meses): los ejes y las etiquetas
    corresponden al periodo elegido y el selector refleja el periodo de los datos mostrados;
  - **menú «⋮» de una tarjeta:** solo si tiene acciones que funcionan (por ejemplo «Ver
    detalle» hacia su reporte); si no, no se muestra, como el buscador y la campana de UI-21;
  - **agrupación:** los indicadores se agrupan por tema con un encabezado (Ventas, Inventario,
    Rentabilidad). Un grupo sin permiso, módulo o concesión no se muestra.
- **Por qué:** la propuesta del Inicio (I4 a I7) muestra comparaciones, minigráficas y menús que
  hoy no tienen datos ni acciones. Un «↑ 0 %» en verde o una gráfica de relleno dicen algo falso, y
  el dueño decide con eso. Comparar un sábado con el viernes, o los primeros días del mes con el
  mes completo anterior, muestra caídas que no existen.
- **Verifica:**
  - specs de `ui-kpi`: base 0, sin serie, sin comparación, color y texto según el signo y el
    sentido del indicador;
  - página del catálogo visual (UI-14) con esos estados en claro y oscuro;
  - tests de Métricas que fijan los periodos comparados (mismo día de la semana anterior y mismo
    tramo del mes anterior) y las series de 7 días, 30 días y 12 meses.
- **Desde:** la ronda del shell administrativo y del Inicio (I1 a I7).

## De las 28 reglas de `estandar_ui.md` de Lite a componentes

| # | Regla de Lite (sección) | En la nueva base |
|---|---|---|
| 1 | Vistas nuevas cumplen el estándar completo; escáner con línea base (§1, §11) | UI-16, lint bloqueante |
| 2 | Un módulo, un nombre (§1) | UI-08, registro de navegación |
| 3 | Layout compartido en toda vista con menú (§1) | Shell de `ui/layout` (rutas hijas del shell) |
| 4 | Tipografía heredada, sin `font-family` en vistas (§1.1) | Tokens de tipografía; stylelint |
| 5 | Cifras en fuente de display con `lining-nums` (§1.1) | `ui-kpi` y `ui-page-header` ya lo aplican |
| 6 | Encabezado de página común (§1.2) | `ui-page-header` |
| 7 | Claro y oscuro con tokens (§2) | UI-01, UI-03 |
| 8 | Prohibidos `bg-white`, `text-black`, `table-dark` y colores fijos (§2) | UI-01, stylelint y ESLint |
| 9 | Amarillo y naranja como texto con su variante `-texto` (§2) | Tokens `-texto` |
| 10 | Contraste AA y revisión en ambos temas (§2) | Test de contraste de tokens; UI-14 |
| 11 | Botones de página con icono y texto; una primaria (§3.1) | `ui/actions`, UI-07 |
| 12 | Crear = primaria con `+` y "Nuevo &lt;objeto&gt;" (§3.1) | `ui-btn-crear` |
| 13 | Exportar uniforme (§3.1) | `ui-btn-exportar` |
| 14 | Acciones por fila solo con icono, con `title`/`aria-label` y orden fijo (§3.2) | `ui-row-actions` tipado |
| 15 | Menú ⋮ con más de tres acciones (§3.2) | `ui-row-actions` (automático) |
| 16 | Acción no disponible con motivo visible (§3.2) | `ui-row-actions` (`deshabilitada: motivo`) |
| 17 | Activar/Desactivar también en ver y editar (§3.2) | Acción tipo `estado` en `ui-page-header` y `ui-modal` |
| 18 | Pie de modal: Cancelar y la acción a la derecha (§3.3) | `ui-modal` |
| 19 | Un solo set de iconos, con variante `-fill` en filas (§4) | Registro de iconos por tipo de acción |
| 20 | Estados con badges globales (§5) | UI-06 |
| 21 | Tablas: números a la derecha, truncado con `title`, vacío estándar (§6) | `ui-tabla` con columnas tipadas |
| 22 | Filtros con valor por defecto, Limpiar y "Mostrando…" (§6) | `ui-filter-bar`, más API-06 |
| 23 | Cantidades con unidad; "Agotado" solo con stock ≤ 0 (§6.1) | UI-05, pipe `cantidad` |
| 24 | Filas: principal más dato de apoyo, descriptivos en texto, sin columna Estado binaria, máximo un badge (§6.2) | `ui-tabla` (`principal`, `estado`), UI-06 |
| 25 | Fechas `dd/mm/aaaa`, con la hora debajo (§6.2) | Pipes `fecha` y `fechaHora`; columna `fecha` |
| 26 | Formularios: obligatorios, límites de la BD, validación en el servidor, contraseña, PIN, select con placeholder (§7) | UI-11, `ui/forms` |
| 27 | Mensajes: un solo mensaje por resultado; toast, confirmación, alerta; errores sin traza (§8) | UI-13, SEG-11 |
| 28 | Detalle en panel lateral desde el ojo; modal corto; página completa para lo largo (§9) | UI-09, `ui-drawer`, `ui-modal` |

## Excepciones

Ninguna acordada.

## Paleta de marca Nianva (UI-19 / H1a)

La fuente sigue siendo `frontend/libs/ui/tokens/tokens.json`; `tokens.css` y `material.scss` se generan con
`node libs/ui/tokens/scripts/generate.mjs`. No se editan a mano.

### Escalas primitivas

| Escala | Uso | Muestras |
|---|---|---|
| `primary` | violeta de marca: interacción, enlaces, foco y selección | 500 `#8b5cf6`, 600 `#7c3aed`, 700 `#6d28d9`, 900 `#4c1d95` |
| `accent` | naranja de marca: CTA puntual, indicador activo y gráficas | 500 `#f97316`, 600 `#ea580c`, 700 `#c2410c`, 900 `#7c2d12` |
| `surface` | neutros fríos con tinte violeta | 0 `#ffffff`, 50 `#f8f7fc`, 200 `#e4e1ef`, 700 `#423c52`, 900 `#1c1828`, 950 `#14112a` |
| semánticos | estados | éxito `#15803d`, peligro `#b91c1c`, advertencia `#b45309` (ámbar), info `#0e7490` |

El oscuro de marca usa `#14112a` de fondo y `#1e1640` para superficie/elevado. El primario oscuro es el
violeta claro `#c4b5fd`; el acento oscuro es `#f97316` con texto `#14112a`.

### Semánticos por tema

| Token | Claro | Oscuro |
|---|---|---|
| `--nv-fondo` | `#f8f7fc` | `#14112a` |
| `--nv-superficie` | `#ffffff` | `#1e1640` |
| `--nv-texto` | `#1c1828` | `#f5f3ff` |
| `--nv-texto-suave` | `#57506b` | `#c4b5fd` |
| `--nv-primario` / `--nv-primario-texto` | `#7c3aed` / `#ffffff` | `#c4b5fd` / `#14112a` |
| `--nv-acento` / `--nv-acento-texto` | `#c2410c` / `#ffffff` | `#f97316` / `#14112a` |
| `--nv-acento-suave` | `#ffedd5` | `#431407` |
| `--nv-foco` | `#7c3aed` | `#c4b5fd` |

Los alias temporales de primitivos incluyen `--nucleo-color-accent-*` para acompañar a los `--nucleo-*`
existentes. El indicador del ítem activo de la barra lateral usa `--nv-acento-suave` y `--nv-acento`.

### Regla de uso

- ~90 % neutros: fondos, superficies, bordes y texto.
- Morado para interacción: enlaces, botones, foco y selección.
- Naranja poco: CTA principal puntual (como COBRAR), indicador del menú activo y gráficas.
- Botón con texto blanco sobre naranja: usar el 700 (`--nv-acento` en claro); el 500 no cumple AA con blanco.
- Degradados naranja→morado solo en login, bloqueo y estados vacíos; nunca en tablas ni formularios.

### Contraste (WCAG AA)

| Par | Claro | Oscuro | Mínimo |
|---|---:|---:|---:|
| texto / fondo | 16.27:1 | 15.59:1 | 4.5 |
| texto-suave / fondo | 7.13:1 | 7.61:1 | 4.5 |
| texto / superficie | 17.35:1 | 14.11:1 | 4.5 |
| primario-texto / primario | 5.70:1 | 6.63:1 | 4.5 |
| acento-texto / acento | 5.18:1 | 7.97:1 | 4.5 |
| acento / acento-suave | 4.52:1 | 6.04:1 | 4.5 |
| peligro / superficie | 6.47:1 | 5.91:1 | 4.5 |
| éxito / superficie | 5.02:1 | 9.38:1 | 4.5 |
| advertencia / superficie | 5.02:1 | 9.79:1 | 4.5 |
| info / superficie | 5.36:1 | 9.04:1 | 4.5 |
| foco / fondo | 5.35:1 | 6.63:1 | 3.0 |
| texto / tabla-cabecera-fondo | 15.61:1 | 12.36:1 | 4.5 |
| texto-suave / tabla-cabecera-fondo | 6.84:1 | 6.04:1 | 4.5 |

El test `libs/ui/tokens/src/lib/tokens-contraste-marca.spec.ts` lee los pares de `tokens.json` y exige estos
mínimos en los dos temas.

Última corrección: `--nv-primario` ya no es azul Tailwind y `--nv-fondo` oscuro ya no es slate; la paleta
de marca se aplica desde los tokens.

## Marca Nianva POS (UI-19 / H8)

El nombre visible del producto es **Nianva POS**; «Núcleo» queda como nombre técnico del módulo backend,
clases, selectores y prefijos `nucleo-*`.

- **Pieza:** `ui-marca` (`libs/ui/layout`) muestra el logo y el nombre; `LOGO_MARCA` permite sustituir el logo y
  `tamano` cubre `sm` (28 px, barra lateral) y `md` (56 px, login).
- **Nombre:** una sola constante, `MARCA_PRODUCTO` (`libs/ui/layout`). La usan `MARCA_TITULO`, el login y la
  barra lateral; no se repite el texto en las pantallas.
- **Logo:** `libs/ui/layout/src/assets/marca/logo-n.webp` (WebP 112×112); `pos` y `catalogo-ui` lo sirven como
  `/assets/marca/logo-n.webp` desde el bloque `assets` de su `project.json`. En login acompaña al `<h1>`; en la
  barra lateral aparece junto al nombre y, colapsada, solo el logo. Con nombre el logo es decorativo (`alt=""`);
  sin nombre usa `alt="Nianva POS"`.
- **Título de pestaña:** `TituloDesdeRegistro` forma `Nianva POS · <pantalla>`. Las rutas declaran solo el
  nombre de la pantalla (`Iniciar sesión`, `Detalle de producto`); sin `title` queda `Nianva POS`.
- **APP_NAME:** el ejemplo de entorno usa `APP_NAME="Nianva POS"`. Cambiarlo modifica el nombre de la cookie de
  sesión y el prefijo de caché; los usuarios deben volver a iniciar sesión una vez.
- **Log técnico:** `producto_origen` de `logs_sistema` es fijo `nianva-pos`, independiente del nombre comercial.