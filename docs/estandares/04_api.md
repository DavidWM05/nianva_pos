# 04. API (API)

> Aprobado el 2026-10-30. Formato: **Regla** · **Por qué** · **Verifica** · **Desde**.
> Se hereda lo que ya funciona en Pro (`API_SPECIFICATION.md` §1): el sobre `{data, meta}`, la
> paginación con `page`/`rows`/`sort_*`/`filtro_*`, `meta.permisos` y `Rule::exists` con
> scope de tenant.

### API-01 · Versión en la ruta
- **Regla:**
  - todas las rutas de la API viven bajo `/api/v1` (`apiPrefix` en `bootstrap/app.php`);
  - las rutas de sesión de Sanctum (`/login`, `/logout`, `/login/2fa-verify`, `/password/*`,
    `/sanctum/csrf-cookie`) viven en `routes/web.php`, en la raíz y sin versión: son el flujo
    de cookie y CSRF, no recursos;
  - el frontend no fija la dirección del backend: la lee de `config.json` al arrancar
    (`urlApi()` / `urlSesion()`); sin ese archivo usa el mismo origen;
  - un cambio incompatible (quitar un campo, cambiar un tipo o un significado) crea `/api/v2`
    para ese recurso, y `v1` se mantiene hasta que todas las instalaciones locales se
    actualicen;
  - agregar un campo opcional no es un cambio incompatible.
- **Por qué:** con instalaciones de escritorio y LAN, el frontend y el backend de un cliente
  pueden quedar en versiones distintas durante una actualización (C5).
- **Verifica:** `Arquitectura/RutasVersionadasTest` (toda ruta `api/*` empieza con `api/v{n}/`
  y ninguna de `routes/web.php` empieza con `api/`).
- **Desde:** Fase 1.

### API-02 · Sobre de respuesta
- **Regla:**
  - éxito: `{ "data": …, "meta": { … } }`;
  - un listado lleva en `meta` `total`, `page`, `rows` y `permisos`;
  - un recurso individual lleva en `meta` los `permisos` relevantes de esa pantalla;
  - siempre se responde con un `JsonResource`, nunca con un arreglo armado a mano ni con un
    modelo serializado directo;
  - el dinero va como cadena decimal (`"1250.50"`) y las cantidades también (`"0.500"`), sin
    float de JSON; las fechas, en ISO 8601.
- **Por qué:** los floats de JSON pierden centavos, y Pro hoy entrega montos sin un formato
  uniforme (C10).
- **Verifica:** una regla de arquitectura (los controladores devuelven `JsonResource` o
  `ResourceCollection`) y tests del contrato OpenAPI (API-08).
- **Desde:** Fase 1, el sobre y la regla de `JsonResource` (con una lista de pendientes que
  solo baja); Fase 3, el dinero y las cantidades como cadena decimal, con DAT-02.

### API-03 · Errores
- **Regla:** solo hay tres formas de error, sin excepciones:

  | Caso | HTTP | Cuerpo |
  |---|---|---|
  | Validación | 422 | `{ message, errors: { campo: [..] } }` (formato nativo de Laravel) |
  | Negocio | 422 / 409 | `{ message, error_code, ...contexto }` |
  | Autenticación, permiso, feature, no encontrado, servidor | 401 / 403 / 404 / 500 | `{ message, error_code }` (más `correlation_id` en 500) |

  - el `error_code` va en `snake_case` y en español, y es estable (`abono_excede_saldo`,
    `modulo_no_activo`): una vez publicado no se renombra;
  - el frontend decide por `error_code`, nunca analizando el `message`.
- **Por qué:** es el contrato que ya usa Pro, y se conserva.
- **Verifica:** un catálogo `docs/estandares/catalogo_error_code.md`, generado desde las
  excepciones por un comando, y un test que falla si una excepción de negocio no tiene
  `error_code` o si dos comparten código.
- **Desde:** Fase 1.

### API-04 · Cada excepción sabe responder
- **Regla (D4):**
  - cada excepción de negocio extiende `ExcepcionNegocio` y declara `errorCode()`, `status()` y
    `contexto()`;
  - un solo manejador genérico en `bootstrap/app.php` las convierte al sobre de API-03;
  - no se agrega un mapeo por excepción en `bootstrap/app.php`.
- **Por qué:** el mapeo central de Pro (95 menciones en `bootstrap/app.php`) crece con cada
  módulo y se desincroniza (C1).
- **Verifica:** `bootstrap/app.php` sin referencias a excepciones concretas (test de
  arquitectura) y el test del catálogo de API-03.
- **Desde:** Fase 1.

### API-05 · Validación de entrada
- **Regla:**
  - un FormRequest por endpoint de escritura (ARQ-02);
  - toda FK hacia una entidad con tenant se valida con `Rule::exists(...)->where('tenant_id', …)`
    o resolviendo el modelo con su scope, nunca con `exists:tabla,id` plano (se hereda de
    `API_SPECIFICATION.md` §1.5);
  - los límites (`max`, `min`, `decimal`) coinciden con las columnas;
  - el servidor ignora los campos calculados que lleguen del cliente (totales, precios,
    costos, tipo de producto, unidad) y los recalcula (DAT-02);
  - única excepción: una cotización acepta precio unitario y descuento manuales solo si el
    usuario tiene `cotizaciones.precio_manual`; sin ese permiso se ignoran. Al convertirla
    en venta, la venta recalcula con los precios del sistema.
- **Por qué:** en Lite, el servidor confiaba en precios y totales del navegador hasta que se
  corrigió (convenciones de Lite §4).
- **Verifica:** test de arquitectura (sin `exists:` plano en `rules()`) y tests de manipulación
  (POST con `precio` alterado → se ignora).
- **Desde:** Fase 1.

### API-06 · Listados uniformes
- **Regla:**
  - todo listado acepta `page`, `rows` (como máximo 100), `sort_field` (de una lista blanca),
    `sort_order` y `filtro_<campo>`, más `q` para la búsqueda de texto general;
  - los filtros por defecto de una pantalla los define el backend y vienen en
    `meta.filtros_aplicados`, para que el frontend pinte "Mostrando…" sin adivinar;
  - sin N+1: un listado carga sus relaciones con `with()` (`preventLazyLoading` lo detecta,
    DAT-14).
  - **todo `index` de listado se declara con `Nucleo/Support/Listado::aplicar()`** y responde
    `Resource::collection(...)->additional(['meta' => ...])`. No se escriben `if` a mano por
    filtro. La declaración admite:
    - `campos_ordenables`, `orden_por_defecto` y `direccion_por_defecto`;
    - `busqueda`: columnas propias y columnas de relaciones (`['relacion' => …, 'columna' => …]`)
      para `q`;
    - `filtros` por operador:
      - `like`, con `columnas` y `relaciones` opcionales;
      - `=`;
      - `rango_fechas` (`filtro_<campo>_desde` / `_hasta`);
      - `rango` (`filtro_<campo>_min` / `_max`);
      - `relacion`: valida el id con `ReglasTenant::existe()`, o el ulid publicado con
        `columna_validacion: 'ulid'` (DAT-08), y aplica `whereHas` si se declara
        `relacion`/`columna` (también en relaciones «tiene muchos»);
    - `filtros_por_defecto`: un parámetro presente y vacío (`filtro_activo=`) desactiva el
      valor por defecto;
    - `alcances`: filtros con nombre y su consulta declarada (por ejemplo, vencidos o con saldo).
      Se activan con un parámetro verdadero, o con cualquier valor si declaran `valor => true`;
  - en un filtro `relacion`, un id o ulid de otro tenant, o uno que no existe, devuelve **cero
    filas**, nunca un 500 ni filas de otro tenant;
  - al cambiar un `index`, se conservan los parámetros que ya aceptaba (`filtro_*`, `sort_field`,
    etc.), y se revisa qué consumidores dependen del filtro por defecto. Un consumidor que
    necesita todos los registros manda el parámetro vacío de forma explícita.
- **Por qué:**
  - en Lite, cada pantalla tenía sus propios filtros por defecto y su texto "Mostrando…";
  - en Pro hay N+1 en reportes (`consideraciones_futuras.md`);
  - en UI-19 (H6) cada `index` filtraba con su propio código y validación; una relación sin
    validar el tenant podía filtrar por registros ajenos.
- **Verifica:**
  - un test de contrato por listado y la suite con `preventLazyLoading`;
  - `Arquitectura/ListadosUniformesTest` exige `Listado` y el sobre en cada listado, con una
    lista `PENDIENTES` que solo baja;
  - `Arquitectura/RespuestasConResourceTest` exige el `Resource`;
  - cada listado tiene su test `Filtros<Listado>Test` con sus filtros, el aislamiento por tenant
    de las relaciones y los parámetros históricos.
- **Desde:** Fase 1; `Listado` y sus operadores, desde UI-19 H6 (2026-12).

### API-07 · Idempotencia en operaciones de dinero
- **Regla:**
  - `POST` de venta, abono, pago, devolución, cierre de caja y compra exigen el encabezado
    `Idempotency-Key` (un ULID generado por el cliente al abrir el formulario);
  - una segunda petición con la misma clave devuelve la respuesta original sin repetir la
    operación;
  - las claves se guardan 24 horas por tenant.
- **Por qué:** un doble clic en "Abonar" podía registrar dos abonos (L-04); en LAN, los
  reintentos por red inestable son normales.
- **Verifica:** un test por endpoint (dos POST con la misma clave → una operación y respuestas
  iguales; sin la clave → 428).
- **Desde:** Fase 4.

### API-08 · Contrato OpenAPI
- **Regla:**
  - la especificación OpenAPI se genera desde el código (Scramble o equivalente) en cada build;
  - el frontend genera sus tipos y clientes desde ese archivo, sin interfaces escritas a mano
    para las respuestas;
  - un cambio en el contrato aparece como diff en el PR.
- **Por qué:** en Pro, `API_SPECIFICATION.md` tuvo que corregir lo que decía
  `02_CONTRATO_API.md` (su §1 se titula "reales, no las citadas"): un documento escrito a mano
  se desincroniza.
- **Verifica:** CI regenera la especificación y falla si difiere de la versionada, y un test de
  respuestas contra el esquema en las pruebas HTTP.
- **Desde:** Fase 1, la especificación generada y su diff en CI; Fase 2, los tipos y clientes
  generados en el frontend.

### API-09 · Features y permisos en la respuesta
- **Regla:**
  - `GET /v1/sesion` devuelve el usuario, la sucursal y la terminal activas, los permisos, las
    features del plan, los límites, el perfil de giro y la configuración regional;
  - el frontend arma el menú, los guards y los formatos solo con eso;
  - una feature apagada responde 403 `modulo_no_activo`, y un límite excedido, 422
    `limite_plan_excedido`.
- **Por qué:** un solo punto de verdad para lo que el usuario puede ver y hacer.
- **Verifica:** un test de contrato de `/v1/sesion` por plan.
- **Desde:** Fase 2; los límites, en la Fase 7.

### API-10 · Registros inactivos en operaciones nuevas
- **Regla:**
  - un registro maestro inactivo (`activo = false`: cliente, producto, proveedor, método de
    pago…) no se usa en una operación nueva (venta, apartado, cotización, compra…);
  - el servidor es quien lo impide: la Action o el FormRequest rechaza el registro inactivo con
    un error de negocio con su `error_code` (API-03), no solo la pantalla;
  - los buscadores y selectores para una operación nueva piden solo activos;
  - los filtros de listados, los reportes, el detalle de documentos existentes y las cuentas
    (CxC, CxP) siguen mostrando los inactivos: un cliente dado de baja puede tener saldo o
    historial;
  - desactivar un registro no modifica los documentos que ya lo usan.
- **Por qué:** en UI-19 (H6c1a, hallazgo T1) el buscador de clientes del TPV ofrecía clientes
  inactivos, y nada en el servidor impedía venderles.
- **Verifica:** por cada operación, un test de feature que manda un registro inactivo y espera
  el `error_code`, y uno que confirma que el listado con `filtro_activo=` vacío lo sigue
  mostrando.
- **Desde:** UI-19 H5 (B4); cada operación la cumple al tocarse, con clientes en venta y
  apartado primero.

## Excepciones

Ninguna acordada.
