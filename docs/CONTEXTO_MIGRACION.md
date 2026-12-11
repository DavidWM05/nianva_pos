# Contexto de la migración: Nianva POS adaptable

> **Para:** la sesión de trabajo (Claude u otro agente) que continúa en este repo, y el
> responsable del proyecto. Léelo completo antes de proponer o tocar algo.
> **Fecha:** 2026-10-30. Se actualiza al cerrar cada encargo; los commits solo con autorización
> del responsable (PRO-09, paso 5, en `docs/estandares/06_proceso_y_calidad.md`).

## 1. Qué es este repo y qué no

| Repo | Ruta | Papel |
|---|---|---|
| **`nianva_pos`** (`DavidWM05/nianva_pos`) | `C:\Desarrollos\nianva_pos` | **Este.** Base única del producto Nianva POS. Lite, Pro, Full y SaaS son **planes y licencias** de este mismo código, no repositorios distintos |
| `nucleo-erp-base` | `C:\Desarrollos\Nucleo` | Origen: este repo nació como copia de Núcleo el 2026-07-27. **No se toca** |
| `angara_dental` | `C:\Desarrollos\Angara_Dental` | Otro proyecto. **No se toca** |
| `nianva_pos_lite` | `C:\laragon\www\nianva_pos_lite` | Sistema actual (PHP con MVC propio) **en producción** con el cliente de ropa. Solo mantenimiento de seguridad y datos. **Se trabaja en otra sesión**; no lo modifiques desde aquí |
| `Servidor_Licencias` | `C:\Desarrollos\Servidor_Licencias` | Generador de licencias firmadas (RSA). Se ajusta en la Fase 7 |

- La carpeta se llamaba `C:\Desarrollos\Nianva POS`. Algunos documentos anteriores todavía
  pueden decir "Pro" o mencionar la ruta vieja.
- El `README.md` describía el repo como "núcleo que cada vertical clona". Eso **ya no
  aplica**; se reescribió en la Fase 1 como producto único por planes y giros.

## 2. Objetivo

Un solo POS funcional y adaptable:
- **Giros:** ropa, zapatería, boutique, abarrotes o minisúper (con granel), papelería… El giro
  es configuración (atributos, unidades, categorías semilla, etiquetas), no código.
- **Módulos especiales** sobre la misma base: Agenda/citas para barbería, salón o spa y
  gimnasio.
- **Planes con precio** (tabulador): `LITE_MONOCAJA`, `PRO_MONOCAJA`, `PRO_MULTICAJA_LAN`,
  `FULL_CFDI`, `SAAS_*`. Cada plan da features y límites (sucursales, cajas, usuarios),
  verificados en el backend.
- **Entornos:** escritorio monocaja, LAN multi-tienda, servidor propio o rentado, y SaaS (BD
  compartida con `tenant_id`).
- **Aprender de los errores de Lite:** estándares y sistema de diseño **antes** de construir
  pantallas, para no ajustar responsividad, colores y formato vista por vista.

## 3. Decisiones tomadas por el responsable

1. **Se adapta este repo, no se empieza de cero:**
   - **se conserva** la plataforma: tenancy (`BelongsToTenant`), roles y permisos, 2FA,
     licencias, `ModuloActivo`, auditoría y el contrato `{message, error_code}`;
   - **se rehacen** el catálogo, los precios, las cantidades (de `int` a decimal), el TPV y toda
     la capa de UI.
2. **SaaS** con BD compartida y `tenant_id` (la que ya trae el repo).
3. **Esquema nuevo** bien diseñado. El cliente de ropa se iba a migrar desde Lite con un ETL en la
   Fase 9; la fase se omitió el 2026-12-07 (ver la tabla de fases).
4. **Lite** solo recibe la Fase 0 y mantenimiento. El precio y el costo por variante, y las
   compras que sugieren el precio de venta, se hacen **aquí** (Fases 3 y 5).
5. **Módulos congelados** (opcionales y sin inversión): Nómina, Préstamos, Delivery y CRM
   avanzado.
6. **Estándares antes que funcionalidad.**
7. **Cierre de la Fase 2 (2026-11-13):**
   - **orden:** primero se cierra todo lo técnico (50l, 50n-b, contadores y estas
     decisiones); la revisión visual va al final y solo trae ajustes de frontend;
   - **filas acotadas:** UI-02 se cumple con pantallas solo de `libs/ui` y sin PrimeNG
     (ESLint y línea base). Pasan a la Fase 3: los servicios de `domain/*` (ARQ-12b), los
     estados contra los enums del contrato (UI-06b) y los límites de formulario desde
     OpenAPI (UI-11b);
   - **tema (UI-03):** se queda la clase `.nv-tema-oscuro` en `<html>`; se corrigió el
     estándar, no el código;
   - **PRO-01 autorizados:** retirar los dos casos de `tema.service.spec.ts` que fijan
     "claro" (tema por defecto "sistema", 50n-b); los specs de caja y de los 4 reportes
     pasan al formato del pipe `dinero` (**Hecho** en `fix/formato-caja-reportes`); `ConfiguracionSeguridad` se alinea con el contrato
     (`minutos_inactividad` obligatorio) con sus specs;
     **Hecho** en `fix/configuracion-seguridad-contrato` (`configuracion-seguridad-contrato.spec.ts`);
   - **un usuario tiene al menos un rol:** el backend lo valida al crear y editar, y la
     pantalla lo exige.
     **Hecho** en `fix/usuario-rol-minimo` (`UsuarioRolMinimoTest`, `usuario-form-rol-minimo.spec.ts`).
   - **cierre (2026-11-14):** los módulos congelados quedan exentos de UI-05, UI-06 y UI-08
     por ARQ-10 (cambio mínimo); los 4 reportes pasan a la Fase 6 (UI-10). Configuración,
     detalle de venta, Preferencias y el visor de auditoría se terminaron antes de cerrar.
8. **UX después de la Fase 2 (2026-11-14),** al comparar `pos` con Nianva POS Ropa:
   - **Inicio con KPIs** del negocio en la Fase 6 (fila UI-10b), sobre la capa de métricas;
   - **maquetación de página como regla** (UI-19): un mismo diseño en todas las pantallas,
     salvo casos especiales como el TPV;
   - **revisión visual y optimización de UX/UI al terminar la Fase 6** (no antes): ahí se
     aplica UI-19 y se hacen los ajustes anotados al cerrar la Fase 2;
   - **TPV de la Fase 4:** se diseña desde cero, como dice el plan, tomando el TPV de
     Nianva POS Ropa como referencia de qué considerar: ticket fijo a la derecha con
     total y Cobrar, búsqueda con escáner y filtro de categorías, vista en lista o
     grilla, cliente con "Cambiar", cupón y descuento manual, y pantalla completa.
9. **Precios e impuestos de la Fase 3 (2026-11-15),** que destraban ARQ-05c, el catálogo
   (resto de DAT-01), DAT-15 y DAT-03:
   - **impuestos:** el precio se captura con IVA incluido (el de la etiqueta es el que paga
     el cliente) y el impuesto se desglosa hacia atrás en el ticket; la tasa va por producto
     (16 %, 8 %, 0 % o exento) con una tasa por defecto del tenant. El IEPS queda para
     después, sin rehacer lo anterior;
   - **precio por variante:** la variante puede tener precio y costo propios, opcionales; si
     no los tiene, hereda los del producto. Cambiar el precio del producto mueve solo a las
     variantes que heredan. Reglas y listas de precio parten del precio resuelto, y la línea
     guarda el precio usado (DAT-03). Un "precio extra" por valor de atributo, como en Odoo,
     queda como posible mejora;
   - **reglas combinables (L-26):** cada regla tiene prioridad y una bandera
     `combinable`; sin bandera gana solo la de mayor prioridad. El tenant configura si el
     cupón se suma a las promociones;
   - **`valor` separado (DAT-02):** `reglas_precio.valor` y `cupones.valor` se parten en
     porcentaje (`decimal(7,4)`) y monto (`decimal(12,2)`).
10. **Resto de la Fase 3 (2026-11-15),** que destraba ARQ-05c, el resto de DAT-01 y ARQ-07:
    - **presentaciones:** una presentación (por ejemplo, caja de 12) puede tener precio
      propio, opcional; si no lo tiene, cuesta el precio unitario resuelto × factor. El
      stock y el libro siempre van en la unidad base;
    - **listas de precio:** el cliente puede tener una lista asignada y el cajero con
      permiso puede elegir otra en la venta; sin lista, rige el precio resuelto. Las reglas
      aplican después, sobre el precio de lista;
    - **cupón no combinable:** si el tenant configura que el cupón no se suma a las
      promociones, el cupón descuenta solo sobre las líneas sin regla aplicada; si todas
      tienen promoción, se rechaza con su `error_code`;
    - **perfiles de giro iniciales (ARQ-07):** genérico (sin atributos), ropa/calzado
      (Talla y Color; pieza), abarrotes (sin atributos; pieza, kg y l) y ferretería
      (Medida y Material; pieza, metro y kg). Son datos, no código; agregar otro es un
      archivo más.

## 4. Fases

| Fase | Contenido | Estado |
|---|---|---|
| 0 | Endurecer Lite en producción (XSS, aislamiento por sucursal, transacción en abonos, límite de intentos de la clave de admin, costo en cambios, compras) | En Lite, otra sesión; implementado y en pruebas manuales |
| 1 | Estándares (`docs/estandares/`) y saneamiento de este repo | **Hecho** el 2026-11-02. Estándares aprobados el 2026-10-30 |
| 2 | Sistema de diseño `libs/ui/*` (tokens, formato, layout, acciones, datos, feedback, overlays, forms, print) y catálogo visual; incluye el teclado de PIN (SEG-12) | **Hecho** el 2026-11-14 |
| 3 | Catálogo (variante = SKU con precio y costo heredables, atributos genéricos, unidades y presentaciones, impuestos), inventario por libro y `PricingService` | — |
| 4 | TPV, terminales, sesiones de caja, folios por serie e impresos; bloqueo de pantalla con PIN (SEG-12) y autorización de supervisor (SEG-05); TPV desde cero con Nianva POS Ropa como referencia | — |
| 5 | Apartados, devoluciones y cambios, crédito (libro), cotizaciones, compras (sugieren el precio), cuentas por pagar y gastos | — |
| 6 | Capa de métricas y reportes; Inicio con KPIs del negocio | — |
| 7 | Perfiles de giro, planes del tabulador, licencia firmada | **Hecho** el 2026-11-28 |
| 8 | Entornos: escritorio, LAN, servidor, SaaS; instalador y actualizador | — |


| 9 | ETL del cliente de ropa (Lite → nueva base), ensayo y corte; `usuarios.pin_hash` se copia tal cual (bcrypt, compatible con `Hash::check`) para que los cajeros conserven su PIN | **Omitida** el 2026-12-07: el cliente de ropa se queda en Lite, su sistema a medida en producción; nianva_pos se entrega a clientes nuevos |
| 10 | Módulo Agenda | — |
| 11 | CFDI 4.0 (Full) | — |

El detalle completo (hallazgos, entregables y verificación por fase) está en el plan
maestro: `C:\laragon\www\nianva_pos_lite\Docs\plan_pos_adaptable.md`, que vive fuera de este
repo.

## 5. Estado al 2026-10-30

- **Estándares aprobados** en `docs/estandares/`:
  - `README.md`: índice, glosario, decisiones D1-D5, conflictos C1-C11 con el código actual y
    las 32 lecciones de origen;
  - `01_arquitectura` a `06_proceso_y_calidad`;
  - decisiones: `id` bigint + `ulid` público (D1), costo promedio ponderado (D2, DAT-15),
    `decimal(14,3)` (D3), `error_code` en cada excepción (D4) y Actions de aplicación (D5);
  - nada de código se ha cambiado todavía.
- **Verificación tras el cambio de nombre de la carpeta:**
  - backend: `composer dump-autoload` y `php artisan test` con **296/296 en verde**;
  - frontend: dependencias reinstaladas con `pnpm install` (los enlaces apuntaban a la ruta
    vieja). `npx nx build nucleo-shell` compila con el aviso de presupuesto de bundle, que
    ya está registrado en `consideraciones_futuras.md`;
  - `nx run-many -t test` da **419/420**: un timeout de 5 s en
    `apps/nucleo-shell/src/app/modules/tpv/pages/ventas-list/ventas-list.component.spec.ts`
    ("anular pide un motivo y lo envia al confirmar"), probablemente intermitente bajo carga.
- **CI** (primer encargo del saneamiento, hecho por DS): `.github/workflows/ci.yml` con tres
  jobs, `Backend` (`php artisan test`), `Frontend` (`pnpm nx run-many -t test`) y
  `Escaneo de skip sin referencia`. Se borró el `frontend/.github/workflows/ci.yml` de Nx, que
  nunca corría. Falta activar la protección de `master` cuando la primera corrida pase.
- **Spec intermitente** de `ventas-list`: no reproducible en más de 20 corridas, ni con un solo
  worker. No se cambió nada; si reaparece en CI, se abre un encargo con esa evidencia. Los 6
  specs que llaman `vi.useFakeTimers()` (`usuarios-list`, `metodos-pago-list`, `roles-list`,
  `clientes-list`, `categorias-list`, `departamentos-list`) restauran el reloj en `afterEach`
  (revisado el 2026-10-31).
- **Línea base inicial** (medida por DS; el séptimo encargo la dejó en cero, ver abajo):
  - `vendor/bin/pint --test`: 84 archivos con fallas;
  - `nx run-many -t lint`: 9 errores en `ui-shared` (selectores sin prefijo `lib`) y 7
    warnings (`no-non-null-assertion`);
  - `nx build nucleo-shell`: en verde, con los avisos del presupuesto del bundle y de `qrcode`.
- **C1 resuelto** (segundo encargo, hecho por DS): las 45 excepciones de negocio extienden
  `ExcepcionNegocio` y `bootstrap/app.php` tiene un solo manejador genérico. Catálogo en
  `docs/estandares/catalogo_error_code.md` (`php artisan errores:catalogo`). Los tres códigos
  de CxP que repetían los de CxC pasan a `cuenta_pagar_ya_pagada`, `cuenta_pagar_anulada` y
  `cuenta_pagar_con_abonos`.
- **Validaciones de negocio, de 500 a 422** (tercer encargo, hecho por DS): se revisaron los
  46 `throw new InvalidArgumentException` de los Services. Las 20 que llegaban a HTTP
  respondían 500; ahora responden 422:
  - 10 casos con 9 excepciones nuevas (`caja_ya_cerrada`, `venta_total_negativo`,
    `venta_ya_anulada`, `devolucion_variante_no_vendida`,
    `devolucion_excede_cantidad_vendida`, `cotizacion_total_negativo`,
    `plan_pago_ya_activo`, `cuota_ya_pagada`, `pago_cuota_insuficiente`);
  - 10 con validación de entrada: variante y cliente con scope de tenant
    (`Inventario/Support/ReglasVariante`) y las reglas condicionales de `items_nuevos` en
    Devoluciones.

  También se corrigió que una compra aceptaba el proveedor de otro tenant. Las que no
  llegan a HTTP siguen como guarda interna. Delivery (congelado) sigue respondiendo 500 con
  una variante de otro tenant. Backend: 324 tests.
- **Reglas `exists` con scope de tenant, API-05** (cuarto encargo, hecho por DS): se
  revisaron 46 reglas `exists`. Las que apuntan a tablas con tenant filtran por él con
  `Nucleo/Support/ReglasTenant` (`existe` y `existeGlobalODelTenant` para `metodos_pago`,
  `unidades_medida` y `roles`) o con reglas por relación (`ReglasVariante`, `ReglasCuota`,
  `ReglasCaja`). Antes se podían crear cotizaciones, ventas, productos o usuarios con datos
  de otro negocio. También se corrigieron los módulos congelados. `usuarios` filtra por el
  tenant exacto, porque `tenant_id` NULL es superadmin. El test
  `Arquitectura/ExistenciasConTenantTest` impide volver a escribir un `exists` sin el
  filtro.
- **Unicidad con tenant, DAT-09 y C4** (quinto encargo, hecho por DS): `producto_variantes`
  tiene `tenant_id` propio, que el modelo copia del producto al crearse, e índice
  `UNIQUE(tenant_id, codigo_barras)`. `insumos.sku` y `gift_cards.codigo` también son
  únicos por tenant. La validación y el generador automático de códigos de barras
  comprueban duplicados solo dentro del tenant. El test
  `Arquitectura/UnicidadConTenantTest` revisa todos los índices únicos; las excepciones
  son `usuarios.correo` (el login busca por correo antes de conocer el tenant) y
  `empleados.usuario_id` (uno a uno). Las migraciones se reescribieron (DAT-11): las bases
  de desarrollo locales necesitan `php artisan migrate:fresh --seed`.
- **C11 resuelto, ARQ-03** (sexto encargo, hecho por DS): cuatro Actions en
  `backend/app/Aplicacion/` (`RegistrarVenta`, `RegistrarDevolucion`, `CerrarCaja`,
  `ObtenerResumenInicio`), con la transacción dentro y tests de atomicidad. Los
  controladores quedaron delgados y el contrato HTTP no cambió. Se retiró la lista de
  "instancias de orquestación en Controller". Decisión del responsable: los módulos de
  extensión pueden depender de los módulos base, nunca entre sí. El test
  `Arquitectura/DependenciasEntreModulosTest` verifica el grafo. Backend: 377 tests.
- **Análisis estático bloqueante, PRO-05 y PRO-03** (séptimo encargo, hecho por DS): el job
  Backend corre `pint --test` y PHPStan nivel 8 con Larastan (`backend/phpstan.neon`). La
  deuda de PHPStan queda congelada en `backend/phpstan-baseline.neon`: 1496 errores, sin
  corregir ninguno. En cada PR, CI falla si ese total sube respecto a la rama base. Pint
  reformateó 82 archivos del backend (solo formato). ESLint de `ui-shared` usa el prefijo
  `nucleo` y queda en 0 errores; los 7 warnings `no-non-null-assertion` de las specs se
  conservan. Al instalar Larastan, Composer reportó 23 advisories de seguridad en 6
  paquetes (pendiente).
- **C7 resuelto, DAT-14** (octavo encargo, hecho por DS): fuera de producción, Eloquent
  lanza excepción si descarta un campo, si carga una relación perezosa en una colección
  (N+1) o si se lee un atributo no seleccionado. Se corrigieron `AuditObserver` (lee
  `tenant_id` solo si el modelo tiene la columna), `ProductoResource` (`stock_total` solo
  en el listado) y `RevalidarLicenciasCommand` (`with('tenant')`). Excepción a PRO-01
  autorizada: `$usuario->refresh()` en los helpers de `AuthTest` y `UsuarioControllerTest`,
  porque `actingAs()` quita la marca de recién creado y el usuario en memoria no tenía las
  columnas de 2FA. No se encontraron N+1 en los listados. Backend: 381 tests; línea base
  de PHPStan: 1495. En desarrollo local, una ruta sin test con N+1 ahora responde 500.
- **C2 resuelto, SEG-03** (noveno encargo, hecho por DS): decisión del responsable, el
  middleware `permiso:*` de cada ruta es la única autoridad; se retiraron las 6 Policies de
  Núcleo (registradas con `#[UsePolicy]`, nadie las llamaba). Huecos cerrados:
  `unidades-medida` no exigía permiso (y su controller fallaba por un `use` faltante);
  `GET /auditoria` ahora exige `auditoria.ver` (el visor de historial muestra "No tienes
  permiso" ante un 403); anular una CxP pedía `cuentas_pagar.ver` y ahora
  `cuentas_pagar.anular` (permiso nuevo en el seeder). Tests: `RutasConPermisoTest` (10
  rutas exentas con razón) y `MatrizPermisosTest` (admin y vendedor, 89 rutas; quedan fuera
  60 con route model binding). Excepción a PRO-01 autorizada en 4 tests (permisos del
  usuario de prueba; el de `/auditoria` sin permiso se reescribió). Backend: 390 tests;
  línea base de PHPStan: 1479.
- **C3 resuelto, SEG-02** (décimo encargo, hecho por DS): `Nucleo/Support/SucursalOperacion`
  resuelve la sucursal de una operación. Es la del usuario; otra solo con el permiso nuevo
  `sucursales.todas` y si es del mismo tenant. En escrituras responde 422
  `sucursal_no_permitida` (o `sucursal_requerida` si el usuario no tiene sucursal); en
  filtros ignora la solicitada. Se aplicó en `POST /cotizaciones`, `POST /pedidos`,
  `POST /insumos/{insumo}/stocks`, `POST /nominas/generar` (antes la tomaban del payload,
  ahora opcional) y `GET /ventas/reporte`. La asignación de sucursal a usuarios y empleados
  es un atributo y queda exenta en `Arquitectura/SucursalDelContextoTest`. Corrección
  propia en la revisión: un usuario sin sucursal ni `sucursales.todas` ya no ve el reporte
  de todas las sucursales. Ningún test existente modificado. Backend: 417 tests; línea
  base de PHPStan: 1477. En una instalación existente, `sucursales.todas` aparece al correr
  `NucleoRolesPermisosSeeder`.
- **C8, ARQ-02, lote 1** (undécimo encargo, hecho por DS): base
  `Nucleo/Http/Requests/SolicitudNegocio` (`authorize()` en `true`, `toDto()` abstracto) y
  FormRequests + DTOs `readonly` en Tpv (ventas, cotizar, anular, abrir y cerrar caja),
  Apartados (crear, abonar, cancelar), Devoluciones y Gastos (listar y crear).
  `RegistrarVenta` y `RegistrarDevolucion` reciben su DTO; los Services compartidos
  conservan su firma (se migran después). Refactor sin cambio de comportamiento: ningún test
  existente modificado. `Arquitectura/EntradasTipadasTest` deja 29 controllers en
  `PENDIENTES`. Fuera del test queda `RequiereDosFactorReciente`, un middleware que también
  valida. Backend: 422 tests; línea base de PHPStan: 1458.
- **C8, lote 2** (duodécimo encargo, hecho por DS): Inventario (categorías, departamentos,
  productos, variantes, proveedores, compras), Precios (cupones, validar cupón, reglas de
  precio) y Crm (clientes, planes de pago). Un `Guardar<Recurso>Request` por recurso para
  crear y editar. Las ediciones parciales conservan la diferencia entre campo ausente y
  `null` (`camposPresentes()` / `datosPresentes()`), con un test por recurso. Las reglas de
  precio siguen limpiando los campos del tipo anterior, como antes. Corrección propia en la
  revisión: un mensaje de `GuardarReglaPrecioRequest` llegó con la codificación rota
  (`categor??a`); se corrigió y lo cubre `Precios/ReglaPrecioMensajesTest`. El checklist de
  DS busca U+FFFD, pero esta rotura (`??`) no lo usa. Quedan 19 controllers en `PENDIENTES`.
  Backend: 431 tests; línea base de PHPStan: 1441.
- **C8, lote 3** (decimotercer encargo, hecho por DS): extensiones activas (Cotizaciones,
  CxC, CxP, GiftCards, Produccion, UnidadesMedida). En cotizaciones y stock de insumos la
  sucursal se resuelve con `SucursalOperacion` dentro del `toDto()` y el DTO la entrega ya
  resuelta. Excepción a PRO-01 autorizada: `SucursalDelContextoTest` también revisa
  `Http/Requests`; DS comprobó que falla si se quita el resolvedor. Ediciones parciales en
  cotizaciones y unidades de medida, con test. Quedan 13 controllers en `PENDIENTES`
  (Núcleo y autenticación, Auditoría, Configuración y los congelados). Backend: 436 tests;
  línea base de PHPStan: 1413.
- **C8, lote 4** (decimocuarto encargo, hecho por DS): Núcleo (login, 2FA, recuperación y
  cambio de contraseña, usuarios, roles, métodos de pago, configuración de seguridad),
  Configuración y Auditoría. Las rutas sin sesión no usan el tenant. Contraseñas, códigos
  TOTP y tokens van en los DTOs con `#[\SensitiveParameter]`. DS se detuvo al ver que roles,
  métodos de pago y configuración revisan el recurso antes de validar (403/404). Decisión del
  responsable: esa guarda va en el `authorize()` del FormRequest con `abort()`
  (`Nucleo/Support/GuardasDeRecurso`); `Nucleo/GuardasDeRecursoTest` comprueba que un
  payload inválido sigue recibiendo el 403/404 y no 422. Excepción a PRO-01 autorizada: la
  entrada de usuario en `ATRIBUTOS` de `SucursalDelContextoTest` apunta al FormRequest.
  Quedan en `PENDIENTES` solo los 4 módulos congelados. Backend: 444 tests; línea base de
  PHPStan: 1404.
- **C8 resuelto, lote 5** (decimoquinto encargo, hecho por DS): módulos congelados
  (CrmAvanzado, Delivery, Payroll, Préstamos), con cambio mínimo. Pedidos y nóminas
  resuelven la sucursal en el FormRequest; la sucursal del empleado es un atributo. La guarda
  de tenant del cliente en CRM avanzado pasó a `authorize()` (`CrmAvanzado/Support/GuardasCliente`).
  Excepciones a PRO-01 autorizadas: la entrada de empleado en `ATRIBUTOS` de
  `SucursalDelContextoTest` y `PENDIENTES` vacía en `EntradasTipadasTest` (DS comprobó que
  sigue fallando si un controller vuelve a validar en línea). Ningún controller valida en
  línea. Backend: 448 tests; línea base de PHPStan: 1392 (1495 al crearla).
- **C5 resuelto, API-01** (decimosexto encargo, hecho por DS): la API vive en `/api/v1`
  (`apiPrefix` en `bootstrap/app.php`). Decisión del responsable: las rutas de sesión de
  Sanctum (`/login`, `/logout`, `/login/2fa-verify`, `/password/*`, `/sanctum/csrf-cookie`)
  quedan en la raíz, sin versión. El frontend lee `apiBaseUrl` de `public/config.json` antes
  del bootstrap (`core/runtime-config.ts`); si falta, usa el mismo origen. Los servicios usan
  `urlApi()` y `urlSesion()` (`core/api-config.ts`). Excepción a PRO-01 autorizada: en 76
  tests del backend solo cambiaron URLs (362 inserciones de `v1/`, verificado con
  `--word-diff`). Corrección propia en la revisión: con base vacía, el interceptor XSRF
  aceptaba `//otro-dominio/...` como propia; ya no, con su test. Los documentos de contrato
  (`02_CONTRATO_API.md`, `API_SPECIFICATION.md`, `MANUAL_TECNICO.md`) pasan a `/api/v1`.
  Backend: 450 tests; `nucleo-shell`: 429. En la Fase 8, el instalador escribe `config.json`.
- **Documentación del repo** (hecho por Claude): `README.md` nuevo (producto único por planes
  y giros, qué leer primero, cómo levantarlo con `/api/v1` y `config.json`, comandos de
  calidad) y `.claude/CLAUDE.md` reescrito como resumen accionable de los estándares (capas
  con FormRequest y DTO, tenant y sucursal, permisos, API, frontend, pruebas y proceso). En
  `backend/README.md` y `frontend/README.md`, las rutas pasan a `/api/v1` y se corrigen dos
  permisos que habían cambiado (anular CxP y unidades de medida). Los nombres del paquete y
  de la app siguen siendo los actuales hasta el renombre.
- **Factories, lote 1, PRO-08** (decimoséptimo encargo, hecho por DS): 40 factories para los
  modelos base, más instalación, licencia y plan, en `Modules/<Modulo>/Database/Factories/`,
  resueltas con `Factory::guessFactoryNamesUsing` en `AppServiceProvider`. Estados con nombre
  (`admin()`, `vendedor()`, `superadmin()`, `anulada()`, etc.). En la revisión, el primer
  entregable creaba las relaciones por adelantado: con tenant y sucursal dados, una venta
  quedaba con cliente y usuario de otro tenant y creaba 9 tenants de más (~32 s). Se corrigió
  a closures perezosos y lo cubre `Factories/FactoriesConDatosDadosTest` (20 casos). Los
  totales de los documentos padre no se sincronizan con sus hijos sin pasar por los
  Services. `Arquitectura/FactoriesTest` exige factory a todo modelo, salvo los pivotes
  (`SIN_FACTORY`) y las 27 extensiones del lote 2 (`PENDIENTES`). Ningún test existente
  modificado. Backend: 519 tests.
- **Factories, lote 2** (decimoctavo encargo, hecho por DS): los 27 modelos de las extensiones,
  con el mismo patrón de closures. `PENDIENTES` de `FactoriesTest` queda vacía: todo modelo
  tiene factory salvo los pivotes. Nota de crédito, cuentas por cobrar y por pagar nacen de las
  factories del lote 1 (devolución, venta y compra) en el mismo tenant. Ningún test existente
  modificado. Backend: 597 tests.
- **Nombres internos** (decimonoveno encargo, hecho por DS). Decisión del responsable:
  - el paquete composer es `nianva/pos`;
  - el workspace Nx es `@nianva/source`, y las librerías, `@nianva/ui-shared` y
    `@nianva/design-tokens`;
  - la app Nx `nucleo-shell` pasa a `pos` (`frontend/apps/pos`, `nx serve pos`, salida en
    `dist/apps/pos`), movida con `git mv`.

  El prefijo de selector `nucleo-` se queda hasta la Fase 2. Excepción a PRO-01 autorizada:
  en 68 specs solo cambió la línea de import (`@nucleo/` → `@nianva/`), verificado con
  `--word-diff`. Un paso nuevo del job `escaneo-skip` falla si reaparecen `@nucleo/`, `@org/`
  o `nucleo-shell`. Los locks no cambiaron de versiones. Los documentos y los README usan los
  nombres nuevos; las entradas anteriores de este archivo conservan los nombres de su
  momento.
- **Frontend por `error_code`, API-04** (vigésimo encargo, hecho por DS):
  - `php artisan errores:catalogo` genera también
    `libs/ui-shared/src/lib/errores/codigos-error.ts` (56 códigos, tipo `CodigoError`), y
    `--check` falla si el `.md` o el TS no están al día (`CatalogoErrorCodeTypescriptTest`);
  - `@nianva/ui-shared` exporta `leerErrorNegocio`, `mensajeError` y `esErrorNegocio`; los 12
    helpers privados de los componentes se eliminaron, y el texto que ve el usuario no cambió;
  - reacciones a un código concreto: `caja_ya_cerrada` recarga la caja; `venta_ya_anulada`
    recarga la lista de ventas, porque ahí vive la anulación; `cuota_ya_pagada` y
    `plan_pago_ya_activo` recargan el plan o la venta; `sucursal_requerida` muestra un mensaje
    fijo en cotización, pedido y nómina.

  Backend: 599 tests; `ui-shared`: 22; `pos`: 436.
- **Grafo sin pendientes, ARQ-03** (vigesimoprimer encargo, hecho por DS):
  - las ventas a plazos pasan de Crm a la extensión `Modules/VentasPlazos` (decisión del
    responsable), movidas con `git mv`: modelos, servicios, controller, requests, DTOs,
    excepciones, `ReglasCuota`, factories y migraciones. Tablas, rutas, permisos y
    `error_code` no cambian; se quitó `Cliente::planesPago()`, que no se usaba;
  - `CajaController::actual()` usa la Action `Aplicacion/Caja/ObtenerCajaActual`.

  `DependenciasEntreModulosTest` queda sin `PENDIENTES`. Excepción a PRO-01 autorizada: en los
  tests solo cambiaron los namespaces de las clases movidas. Backend: 603 tests; línea base de
  PHPStan: 1386.
- **Seguridad de dependencias del backend** (vigesimosegundo encargo, hecho por DS):
  `composer audit` reportaba 23 avisos en 6 paquetes. El más grave era crítico: bypass de
  autenticación en el TokenGuard de Laravel. Se actualizaron esos 6 paquetes y lo que
  arrastraban (50 en total), sin cambiar `composer.json` ni ninguna versión mayor; Laravel
  pasa de 13.20 a 13.39. `composer audit` queda sin avisos, y el job Backend de CI tiene un
  paso nuevo que falla si aparece uno. Ningún test modificado. Línea base de PHPStan: 1385.
- **Guardas de CI de PRO-01 y DAT-12, y CODEOWNERS** (vigesimotercer encargo, hecho por DS):
  el job "Escaneo de skip sin referencia" suma dos pasos, sin cambiar el nombre de ningún job:
  - en cada PR, compara los métodos de test por archivo contra la base del merge (`HEAD^1`) y
    falla si alguno baja o si se borra un archivo de test. La etiqueta `pro-01-autorizado`, que
    pone el responsable, convierte el fallo en aviso; el workflow también corre con `labeled`
    y `unlabeled` para que la etiqueta surta efecto;
  - siempre, revisa la codificación de `backend/{app,config,routes,database,tests}`,
    `frontend/{apps,libs}` y `docs/estandares`: UTF-8 inválido, BOM, U+FFFD y `??` seguido de
    letra. El repo está limpio.

  `.github/CODEOWNERS` marca tests, specs, la línea base de PHPStan, los workflows y los
  estándares. No se exige la revisión del dueño en el ruleset, porque con un solo dueño
  bloquearía sus propios PRs. En la revisión se corrigieron tres fallos: un archivo de test
  nuevo hacía fallar el paso, la comparación usaba la punta de `master` en vez de la base del
  merge (falso rojo si `master` avanzaba) y la etiqueta no volvía a disparar el workflow.
- **Seguridad de dependencias del frontend** (vigesimocuarto encargo, hecho por DS):
  - antes: `pnpm audit --prod` daba 7 avisos (4 altos) y el árbol completo 126 (2 críticos y
    52 altos);
  - cambios: Angular pasa de 22.0 a 22.2, Nx de 23.1 a 23.3 y PrimeNG a 22.1; el resto de las
    herramientas se actualizó dentro de su versión mayor. Hay un override en
    `pnpm-workspace.yaml`, `undici >=7.30.1 <8`, que llegaba por Nx. No hubo salto de versión
    mayor;
  - después: producción sin avisos y el árbol completo sin altos ni críticos;
  - queda un moderado en `minimatch` (dev), que solo se corrige pasando a la 11;
  - el job Frontend corre `pnpm audit --prod` (bloquea con cualquier aviso) y
    `pnpm audit --audit-level high`.

  Las migraciones de Nx 23.2 y 23.3 no aplican: los `targetDefaults` ya declaran `cache` y no
  hay objetivos `prune-lockfile` ni `deploy`. Ningún test modificado; ui-shared 22 y pos 436.
- **Roles y permisos en una edición parcial** (vigesimoquinto encargo, hecho por Claude): un
  `PUT` a un rol o a un usuario que omitía `permisos` o `roles` los quitaba todos (`sync([])`).
  - Ahora `RolDto::permisosParaSync()` y `UsuarioDto::rolesParaSync()` devuelven `null` si la
    lista no llegó, y `update` la conserva.
  - Una lista vacía, o `null` explícito, sí llega y la vacía. Crear sin lista no cambia.
  - El frontend no tenía el problema: sus formularios siempre mandan la lista.
  - Cinco tests nuevos en `RolEdicionParcialTest` y `UsuarioEdicionParcialTest`; los dos que
    reproducen el bug fallaron antes de la corrección.
  - Backend: 608 tests.
- **Seeders por escenario, PRO-08** (vigesimosexto encargo, hecho por DS):
  - **Qué hay:** `database/seeders/Escenarios/` tiene cuatro escenarios (ropa, abarrotes con
    granel, multi-sucursal con 3 sucursales y plan Lite) y `EscenariosSeeder`, que los corre
    todos. No se llaman desde `DatabaseSeeder`.
  - **Cómo siembran:** el catálogo, con las factories. El stock entra por
    `InventarioService::registrarCompra()`, la caja se abre con `CajaService` y las ventas pasan
    por `RegistrarVenta`, así que el kardex cuadra con el stock.
  - **Garantías:**
    - semilla fija, así que dos cargas sobre una BD limpia dan los mismos datos;
    - idempotentes por nombre de tenant;
    - se niegan a correr en producción.
  - **Plan Lite:**
    - plan `lite` con 1 sucursal y 3 usuarios;
    - licencia activa y `modulos_activos` vacío;
    - los límites del plan todavía no se aplican en código.
  - **Granel:** variantes en `kg` con cantidades enteras, hasta la Fase 3 (C6).
  - **CI:** el job Backend corre `migrate:fresh --seed` y los escenarios sobre una SQLite en
    archivo.
  - **Corregido en la revisión:**
    - `VentaController::reporte` respondía 500 fuera de producción, por cargas perezosas en
      `por_metodo_pago` y `top_productos`. Se corrigió con `with()` y dos tests nuevos en
      `VentaReporteTest`; DS lo había esquivado apagando el modo estricto en su test, y ese
      parche se quitó;
    - cada escenario corre en una transacción. Antes, uno que fallaba a medias dejaba su
      tenant y la siguiente corrida lo saltaba incompleto.
  - **Tests:** 11 nuevos (8 de escenarios y 3 de reporte). Backend: 618 tests.
- **Lote de menores de la Fase 1** (vigesimoséptimo encargo, hecho por DS):
  - **Matriz de permisos (SEG-03):** un método nuevo en `MatrizPermisosTest` crea con su
    factory el modelo de cada ruta con route model binding y cubre las 60 rutas por rol.
    `RUTAS_BINDING_SIN_CUBRIR` queda vacía. No hubo hallazgos de seguridad. Si se quita un
    `permiso:*`, el test falla.
  - **Producción:** `PATCH ordenes-produccion/{id}/estado` pide `produccion.completar` en vez
    de `produccion.crear`. Lo cubre `CambiarEstadoOrdenPermisoTest`, que falló antes del
    cambio. El frontend no se tocó, porque Producción está congelado.
  - **`packageManager`:** `frontend/package.json` declara `pnpm@11.5.3`, y CI toma la versión
    de ahí (`package_json_file`) en vez de repetirla.
  - Ningún test existente modificado. Backend: 622 tests.
- **Guardas de ARQ-10, SEG-07 y ARQ-13** (vigesimoctavo encargo, hecho por DS):
  - **CODEOWNERS:** marca los módulos congelados (Payroll, Prestamos, Delivery y CrmAvanzado)
    en el backend y en el frontend. CRM avanzado no tiene carpeta propia en el frontend: se
    listan sus archivos dentro de `modules/crm`;
  - **gitleaks 8.30.1:** se instala en el job "Escaneo de skip sin referencia" con su
    checksum verificado contra el oficial, y escanea el árbol versionado (`gitleaks dir`). El
    historial completo, 121 commits, se revisó en local: sin hallazgos. No hizo falta
    `.gitleaks.toml`;
  - **guardas nuevas en el mismo job:**
    - llaves privadas versionadas (`-----BEGIN … PRIVATE KEY-----`);
    - URLs fijas (`localhost`, `127.0.0.1`, `http://`) en `frontend/apps` y `frontend/libs`;
      solo se permite `public/config.json`;
  - **test nuevo en `runtime-config.spec.ts`:** el mismo build con dos `config.json`;
  - cada guarda se probó fallando y pasando. `pos` queda en 437 tests.
- **Errores sin detalles internos y `storage` fuera del docroot** (vigesimonoveno encargo,
  hecho por DS):
  - **SEG-11:**
    - el middleware global `Nucleo/Http/Middleware/CorrelationId` genera un ULID por
      petición. Lo pone en el contexto del log y en la cabecera `X-Correlation-Id`, y nunca
      acepta uno que mande el cliente;
    - un 500 con `APP_DEBUG=false` responde `{message, error_code: error_interno,
      correlation_id}`, sin SQL, rutas ni trazas. El detalle queda en el log con el mismo id;
  - **API-03:** los errores que no son de negocio llevan su `error_code`. El mapa de status a
    código vive en `Nucleo/Support/MapaErroresHttp` (15 códigos, de `solicitud_invalida` a
    `tiempo_agotado`). `errores:catalogo` los incluye y `CatalogoErrorCodeTest` comprueba
    que no chocan con los de negocio. La validación conserva `{message, errors}` y
    `ExcepcionNegocio` su propio código;
  - **SEG-08:**
    - `filesystems.links` queda vacío y el disco `local` deja de servir archivos
      (`'serve' => false`; Laravel publicaba `storage/{path}` con URL firmada);
    - `GET /storage/...` responde 404;
    - por decisión del responsable, el 403 de una descarga sin permiso se prueba con la
      primera ruta de descarga (Fase 6 u 8);
  - tests nuevos: `ErroresSinDetallesInternosTest` y `StorageFueraDelDocrootTest`, más un
    método en `CatalogoErrorCodeTest`. Ningún test existente modificado. Backend: 633 tests.
- **Rollback y snapshot del esquema; zona horaria del tenant** (trigésimo encargo, hecho por
  DS):
  - **DAT-11, rollback:** el job Backend corre `migrate:fresh` y `migrate:rollback
    --step=1000` sobre SQLite y falla si queda alguna tabla de la app; después vuelve a
    migrar;
  - **DAT-11, snapshot:** `php artisan esquema:snapshot` (con `--check`) genera
    `tests/Fixtures/esquema.json` con tablas, columnas, índices y llaves foráneas, en una
    SQLite temporal propia. Lo comprueban CI y `EsquemaSnapshotTest`. El snapshot es del
    esquema en SQLite; los tipos en MySQL pueden diferir;
  - el `down()` de `make_token_firmado_nullable_en_licencia_local` no devolvía la columna a
    NOT NULL. DS lo corrigió; en la revisión se le devolvió el `comment` original, porque
    `change()` redefine la columna completa;
  - **DAT-06:** columna `zona_horaria` en `configuracion_tenant` (en la migración original,
    por DAT-11), default `America/Mexico_City`, validada con `timezone:all`. Es opcional en
    el `PUT` y la devuelve el Resource. Los cálculos en esa zona van en la Fase 6;
  - tests nuevos: `EsquemaSnapshotTest` y `ZonaHorariaTenantTest`. Backend: 638 tests.
  - Para una BD de desarrollo existente: `php artisan migrate:fresh --seed` y volver a correr
    `DesarrolloSeeder`.
- **Reseteo de emergencia del 2FA** (trigésimo primer encargo, hecho por DS y completado en la
  revisión):
  - **comando `php artisan usuarios:resetear-2fa {correo}`:** pide confirmación, que se omite
    con `--force`. En una transacción borra el secreto, los códigos de recuperación y la
    confirmación; revoca los dispositivos confiables y, con sesiones en base de datos, cierra
    las sesiones abiertas;
  - la auditoría la deja `AuditObserver` al guardar el usuario, con `usuario_id` nulo desde
    consola; el comando no escribe auditoría a mano;
  - en el siguiente login, el admin debe configurar el 2FA de nuevo (423
    `dos_pasos_requeridos`). Reemplaza al paso con `tinker` del README;
  - **seeders:** `DesarrolloSeeder` y los escenarios imprimen también los 8 códigos de
    recuperación de cada admin;
  - **"recordar dispositivo" para admin pasa de 14 a 30 días por defecto**, en
    `TrustedDeviceService`, la migración de `configuracion_seguridad` (reescrita, DAT-11), la
    factory y el comentario de `TenantObserver`. DS se detuvo porque `TrustedDeviceTest`
    fijaba el 14. **Excepción a PRO-01 autorizada por el responsable:** esa aserción y su
    comentario pasan a 30. La completé en la revisión, con dos tests nuevos que fallaron
    antes del cambio;
  - tests nuevos: `ResetearDosFactorCommandTest` (5), dos métodos en `EscenariosSeederTest`
    y dos en `TrustedDeviceTest`. Backend: 647 tests.
  - Para una BD de desarrollo existente: `migrate:fresh --seed`, porque cambió un default de
    `configuracion_seguridad`.
- **Auditoría de SEG-10, API-05 y SEG-01** (trigésimo segundo encargo, hecho por DS):
  - **fase 1:** un informe con tres tablas, revisado con el responsable. Encontró:
    - permisos y roles sin auditoría;
    - cotizaciones que aceptaban el precio del cliente;
    - 15 huecos de aislamiento entre sucursales del mismo tenant (van en el encargo 32b);
  - **SEG-10:** los `sync()` de `rol_permiso` y `usuario_rol` dejan una sola fila por padre y
    petición, con los ids antes y después. Se declaran en `config/auditoria.php`
    (`pivotes`). Solo se registran con un usuario autenticado; desde consola no. Además,
    `ProductoVariante` pasa a ser auditable;
  - **SEG-10, inventario:** por decisión del responsable, el Kardex es la bitácora de
    inventario;
  - **API-05:** tests de manipulación (ventas, cotizar, apartados, devoluciones, compras),
    que ya pasaban con el código actual;
  - **API-05, cotizaciones:** el precio sale de `PrecioService`. Un precio o descuento manual
    solo se acepta con el permiso nuevo `cotizaciones.precio_manual`, que tiene admin. La
    conversión a venta paga con el total que calcula la venta. En el frontend, sin el
    permiso, los campos de precio y descuento son de solo lectura;
  - tests nuevos: `OperacionesSensiblesTest`, `ManipulacionDePreciosTest`,
    `CotizacionPrecioManualTest` y un spec en `lineas-cotizacion`. Backend: 663 tests; `pos`:
    438. La línea base de PHPStan baja a 1384;
  - para una instalación existente: correr `NucleoRolesPermisosSeeder`, para que aparezca
    `cotizaciones.precio_manual`.
- **Aislamiento por sucursal, SEG-01** (encargo 32b, hecho por DS):
  - **el problema:** un usuario sin `sucursales.todas` veía y operaba ventas, apartados,
    devoluciones, cotizaciones, cuentas, pedidos y cajas de otra sucursal del mismo tenant.
    La auditoría del 32 confirmó 15 huecos, más los listados y las rutas con `{id}` manual;
  - **la corrección:**
    - scope global `Nucleo/Scopes/SucursalScope` con el trait `BelongsToSucursal` y su
      bypass `sinSucursal()`;
    - se aplica a `Venta`, `Apartado`, `Devolucion`, `Cotizacion`, `Pedido`, `CajaSesion`,
      `OrdenProduccion` y `Nomina`;
    - por relación, en `CuentaCobrar` (vía la venta), `CuentaPagar` (vía la compra) y
      `NotaCredito` (vía la devolución);
    - no filtra sin usuario autenticado (consola, jobs, seeders) ni con `sucursales.todas`;
      un usuario sin sucursal no ve nada;
    - kardex y gastos filtran en la consulta con `SucursalOperacion::paraFiltro()`;
    - sin cambios de esquema;
  - **test nuevo `Seguridad/AislamientoBindingTest`:** las 60 rutas con binding contra otro
    tenant, y las rutas operativas, las rutas con `{id}`, los listados, el kardex y los gastos
    contra otra sucursal. Las `EXENTAS` llevan su razón;
  - **excepción a PRO-01 autorizada por el responsable:** la función auxiliar
    `crearModeloParaBinding` de `MatrizPermisosTest` crea los recursos operativos en la
    sucursal del usuario del test. La matriz prueba permisos y el aislamiento lo prueba el
    test nuevo. No se perdió ningún método;
  - backend: 666 tests. Los escenarios de seed (con un tenant multi-sucursal) siguen en verde;
  - **pendiente menor:** el scope consulta `tienePermiso('sucursales.todas')` en cada
    consulta. Si se nota en rendimiento, cachear los permisos del usuario por petición.
- **Guardas de arquitectura y codificación** (trigésimo tercer encargo, hecho por DS): cada
  una tiene una lista de pendientes que solo baja. El test falla si aparece una violación
  nueva o si una entrada de la lista ya cumple o ya no existe:
  - **ARQ-08:** `StrictTypesTest` exige `declare(strict_types=1)` en todo PHP nuevo de
    `app/`, `database/` y `routes/`. Los 594 archivos existentes están en
    `tests/Fixtures/sin-strict-types.txt`, y `arquitectura:strict-types-pendientes` solo
    quita entradas. No se agregó `strict_types` a archivos existentes: entra al reescribir
    cada módulo;
  - **ARQ-01:** `ControllersSinConsultasTest` prohíbe `DB::`, `::query(`, `::where(`,
    `::whereIn(` y `->newQuery(` en los controllers. Hay 28 controllers en `PENDIENTES`;
  - **ARQ-06:** `RutasDeModulosOpcionalesTest` exige `modulo:<slug>` en las rutas de los 11
    módulos opcionales. `UnidadesMedida` queda exenta, con su razón;
  - **DAT-12:** el paso de codificación de CI detecta la doble codificación (`Ã` o `Â`
    seguidos de los bytes típicos), y el comando `php artisan conciliar:texto` la reporta en
    la base, junto con U+FFFD, sin corregir nada. En la revisión se ampliaron los tipos de
    columna para cubrir MySQL (`char`, `tinytext`, `mediumtext`, `longtext`);
  - cada guarda se probó fallando y pasando. Backend: 672 tests.
- **Especificación OpenAPI, API-08 (parte de la Fase 1)** (trigésimo cuarto encargo, hecho por
  DS):
  - **Scramble:** `dedoc/scramble` `^0.13.52`, solo como dependencia de desarrollo, por
    decisión del responsable. `composer audit` sigue sin avisos. La UI de `/docs/api` solo
    está en local (`RestrictedDocsAccess`, sin gate: 403 en producción), y con
    `composer install --no-dev` la app arranca sin ella;
  - **artefacto:** `docs/api/openapi.json` (OpenAPI 3.1.2, 117 rutas, 158 operaciones),
    generado con `php artisan scramble:export`. Es estable entre corridas;
  - **corrección en la revisión:** el campo `servers` queda fijo en
    `config/scramble.php`. Con el valor por defecto, Scramble antepone `APP_URL` y el archivo
    cambiaba según el `.env` de cada máquina;
  - **CI:** el job Backend regenera la especificación y falla con el diff si difiere de la
    versionada;
  - **test nuevo `Arquitectura/EspecificacionOpenApiTest`:** comprueba que el archivo es
    OpenAPI 3.x, que incluye todas las rutas de `api/v1` con `permiso:*` (`EXENTAS` vacía) y
    que `/docs/api` está protegido. Backend: 675 tests;
  - **pendientes:**
    - Scramble emitía 19 avisos al exportar, porque los FormRequests que validan con
      `ReglasTenant` no tienen tenant activo al generar. Se resolvió en el encargo 35, y
      resultó que no faltaba nada en la especificación, que salió idéntica;
    - hay 96 `response()->json` sin esquema propio (API-02);
    - los tipos del frontend generados desde la especificación van en la Fase 2.
- **Respuestas con `JsonResource`, API-02 (parte de la Fase 1)** (trigésimo quinto encargo,
  hecho por DS):
  - **guarda:** `Arquitectura/RespuestasConResourceTest` prohíbe `response()->json(` y los
    arreglos, modelos o variables devueltos directo en los métodos públicos de los
    controllers;
    - hay 92 casos en 38 archivos en `PENDIENTES`, por archivo y con su conteo, que solo baja;
    - `AuthController` queda exento por ser sesión web, fuera de `api/v1`;
    - el patrón de un listado está en el docblock:
      `XResource::collection($items)->additional(['meta' => [...]])`;
    - no se convirtió ningún controller: entran al tocar cada módulo;
  - **Scramble sin avisos:** `SolicitudNegocio::tenantId()` devuelve 0 solo en consola y sin
    ruta (el caso de `scramble:export`), y 0 no coincide con ningún tenant. En una petición
    HTTP sin tenant sigue el 500. `SolicitudNegocioTenantTest` comprueba los dos casos. La
    especificación no cambió;
  - backend: 678 tests.
- **Listados uniformes, API-06** (trigésimo sexto encargo, hecho por DS; cierra la Fase 1):
  - **helper `Nucleo/Support/Listado::aplicar()`:** a partir de una declaración por listado
    (campos ordenables con su orden por defecto, filtros `=`, `like` y rango de fechas, columnas
    de búsqueda para `q` y filtros por defecto) aplica `page`, `rows` (máximo 100), el orden y
    los filtros. Devuelve `meta` con `total`, `page`, `rows`, `filtros_aplicados` y `permisos`;
    el listado responde con `XResource::collection()->additional(['meta' => …])`;
  - **convertidos de referencia:** roles y usuarios. Sus respuestas solo ganan claves en
    `meta`, y los specs del frontend siguen en verde sin cambios;
  - **guarda:** `Arquitectura/ListadosUniformesTest` exige el contrato a todo listado fuera
    de `PENDIENTES` (25, que solo bajan): `meta` completo, `rows=500` ≤ 100, `sort_field`
    inválido con el orden por defecto y `q` que filtra. `RespuestasConResourceTest` baja de 92
    a 90 pendientes;
  - **corrección en la revisión:** un parámetro de listado que llega como arreglo
    (`?q[]=x`) daba 500. Ahora se ignora, con un test que falló antes del cambio;
  - Scramble ya no infiere `sort_field` en esos dos listados, porque la lectura de parámetros
    vive en el helper; se documentará cuando se conviertan los demás;
  - backend: 680 tests.
- **Capas Nx y reglas de lint** (trigésimo séptimo encargo, hecho por DS; primero de la Fase
  2):
  - **ARQ-11:** etiquetas `type:app` (`pos`), `type:ui` (`ui-shared`) y `type:tokens`
    (`design-tokens`). `depConstraints` por capa: app → feature, domain, ui, core, tokens;
    feature → domain, ui, core, tokens (nunca otro feature); domain → core; ui → ui, tokens;
    core y tokens → nada. Un proyecto sin etiqueta falla. Una lib nueva lleva `type:*` y, si es
    feature, `scope:<modulo>`;
  - **SEG-04 y UI-15:**
    - regla propia `nianva/no-inner-html` en `frontend/tools/eslint-rules`, con test en Vitest
      y sin Jest. En la revisión se agregó el paso de CI "Probar reglas de lint propias",
      porque ese test no entra en `nx run-many`;
    - `no-restricted-syntax` contra `bypassSecurityTrust*`;
    - `@angular-eslint/template/no-inline-styles`, con una **excepción temporal** decidida
      por el responsable: `allowBindToStyle` permite los 22 `[style]="{ width }"` de
      `p-dialog` (17 archivos) hasta que `ui-modal` los reemplace en la migración de
      pantallas; después se quita;
  - **ARQ-12:** `HttpClient` prohibido en `*.component.ts`;
  - antes de activar cada regla se midió: 0 violaciones, salvo los 22 `[style]`. Cada regla y
    frontera se probó fallando y pasando con proyectos y componentes temporales;
  - frontend sin cambios: ui-shared 22 y pos 438, más los 4 tests de la regla; los mismos
    warnings de lint.
- **`ui/tokens`, una sola fuente y tema oscuro** (trigésimo octavo encargo, hecho por DS):
  - **lib nueva `libs/ui/tokens`** (`@nianva/ui-tokens`, `type:tokens`): `tokens.json` con
    los primitivos de siempre (mismos valores), los semánticos en claro y oscuro (`fondo`,
    `superficie`, `borde`, `texto`, `texto-suave`, `primario`, los estados con su `-texto`,
    `foco`…), las escalas y los breakpoints `sm` 576, `md` 768, `lg` 992 y `xl` 1200;
  - **generador:** `scripts/generate.mjs`, sin dependencias, escribe `tokens.css`, el preset
    de PrimeNG y `breakpoints.ts`. Su `--check` corre en CI (paso "Verificar tokens
    generados");
  - **compatibilidad:** los 51 `--nucleo-*` de antes son alias de los `--nv-*` y se retiran
    al migrar las pantallas. En la revisión se comprobó que los 51 resuelven al mismo valor
    que en `master`, y que el preset da en claro lo mismo que Aura con la paleta anterior: la
    apariencia en tema claro no cambia;
  - **contraste:** `tokens-contrast.spec.ts` exige 4.5:1 en los pares de texto de los dos
    temas, y todos pasan;
  - **tema oscuro:** `darkModeSelector: '.nv-tema-oscuro'` y `TemaService` (preferencia en
    `localStorage`: claro, oscuro o sistema), sin interruptor visible. **Corregido en la
    revisión, con su test primero:** DS dejó "sistema" como valor por defecto, así que con
    el sistema operativo en oscuro la app se habría visto en un tema oscuro a medias y sin
    forma de salir. Ahora el valor por defecto es claro hasta migrar las pantallas, y el
    acceso a `localStorage` está protegido para modo privado;
  - **retiro:** se eliminó `libs/design-tokens`;
  - frontend: ui-tokens 16, ui-shared 22 y pos 444 tests; los mismos warnings de lint.
- **stylelint y línea base del CSS por pantalla** (trigésimo noveno encargo, hecho por DS):
  - **stylelint 16.26.1** con `postcss-scss`, en CI (paso "Revisar estilos con stylelint"):
    sin hex, colores con nombre, `rgb()`/`hsl()` ni `font-family` que no sea un token
    `--nv-font-family*`; sin `@media` en `apps/**` y `feature/**`. Solo `libs/ui/tokens` queda
    exenta;
  - **las 9 violaciones de hoy**, corregidas sin cambiar la apariencia:
    - 6 `white` dentro de `color-mix()` (en `auth-page` y en el `status-badge` de
      `ui-shared`) pasan a `--nv-color-surface-0`, un primitivo `#ffffff` que no cambia en
      tema oscuro;
    - el `monospace` de los códigos de recuperación pasa a un primitivo nuevo,
      `--nv-font-family-mono`;
    - la sombra de la tarjeta de login pasa a otro primitivo nuevo, `--nv-shadow-tarjeta`, con
      el mismo valor;
    - en `styles.scss`, el `font-family` cambia del alias `--nucleo-*` a su `--nv-*`;
  - **`tools/ui-baseline.mjs`:**
    - cuenta las líneas no vacías de cada `.scss`/`.css` y de los estilos inline de
      componentes en `apps/**` y `feature/**`, y las compara con `frontend/ui-baseline.json`
      (3374 líneas en 112 archivos);
    - `--check` falla si un archivo es nuevo, si sube o si baja sin actualizar la línea base;
    - `--actualizar` solo acepta bajadas;
    - el archivo está en CODEOWNERS;
    - **corregido en la revisión:** los estilos inline escritos como cadena (`` styles: `…` ``)
      no se contaban. Ahora sí, y se probó con un componente temporal;
  - las reglas y el script se probaron fallando y pasando con archivos temporales;
  - frontend: ui-tokens 18 (2 nuevos), ui-shared 22 y pos 444 tests; los mismos warnings. La
    vulnerabilidad moderada de `pnpm audit` (`minimatch`, vía `@nx/*`) ya existía.
- **`--check` de los tokens en Windows** (encargo 39b, hecho por DS):
  - **el fallo:** con `core.autocrlf=true`, Git deja los generados en CRLF, y
    `generate.mjs --check` los daba por desactualizados aunque el contenido era igual. CI, en
    Linux, no lo veía;
  - **la corrección:** la comparación pasa a `scripts/contenido-equivalente.mjs`, con el
    mismo criterio que `ErroresCatalogoCommand::contenidoEquivalente()` del backend, y tiene
    su test, que se vio fallar primero. Un token cambiado sin regenerar sigue fallando;
  - ui-tokens: 20 tests.
- **`ui/format` y reglas de plantilla** (cuadragésimo encargo, hecho por DS):
  - **lib nueva `libs/ui/format`** (`@nianva/ui-format`, `type:ui`):
    - pipes `dinero` (`$1,250.50`), `cantidad` (`1 pza`, `0.5 kg`; el cero va solo, como
      `0`), `porcentaje` (en puntos: `16` → `16%`), `fecha` y `fechaHora` (`dd/MM/yyyy HH:mm`
      en la zona del tenant; una fecha sola no se desplaza);
    - aceptan los decimales como texto de Laravel; un valor vacío o no numérico se muestra
      `—`;
    - `FORMATO_REGIONAL` y `provideFormatoRegional()`, por ahora con los valores por
      defecto del backend (`es-MX`, `$`, `America/Mexico_City`);
  - **`nianva/formato-por-pipe` (UI-05):**
    - un campo con `precio`, `monto`, `total`, `cantidad` o `stock` en una interpolación
      debe terminar en `dinero`, `cantidad` o `porcentaje`;
    - prohíbe `date`, `currency`, `number`, `percent` y `decimal`;
    - 53 archivos quedan en `tools/eslint-rules/formato-pendientes.json`, con la regla
      apagada. Un test falla si alguno ya no la viola, así que la lista solo baja; está en
      CODEOWNERS;
  - **`nianva/sin-color-en-plantilla` (UI-01):** colores literales y clases de color fijo
    (`bg-white`, `text-red-500`) en plantillas. Entró sin pendientes: había 0;
  - **corregido en la revisión, con sus tests primero:**
    - la regla no detectaba `venta?.total`, `obtenerTotal?.()` ni `fila['total']`, y marcaba
      `(x.total | dinero)`;
    - ahora recorre el árbol completo de la expresión. El recorrido no sigue `parent`: si lo
      sigue, cada interpolación "ve" la plantilla entera;
  - frontend: ui-format 11, ui-tokens 20, ui-shared 22 y pos 444 tests; reglas propias 14;
    los mismos warnings.
- **Sesión: 401 en todas las pestañas y reintento ante 419** (encargo 41b, hecho por DS en
  paralelo con el 41a):
  - **`SesionEntrePestanasService`:**
    - un 401 (salvo el `GET /api/v1/user` del arranque) o un logout limpian el estado y avisan
      a las demás pestañas por `BroadcastChannel('nianva-sesion')`. Si no existe, se usa el
      evento `storage`, con solo una marca de tiempo;
    - varios 401 navegan una sola vez, y en una ruta pública no se navega;
  - **`csrfRetryInterceptor`:**
    - un 419 en una petición mutante pide `/sanctum/csrf-cookie` y reintenta una sola vez con
      el token nuevo;
    - va antes de `authInterceptor`, así que un 401 del reintento cierra la sesión;
  - **ajustado en la revisión:**
    - el reintento usa `conTokenXsrf()` de `xsrf.interceptor.ts`, en vez de una copia
      propia;
    - se restauró un comentario que DS había borrado en `auth.service.ts`;
  - **verificación por mutación:** los tests de "una sola navegación" fallan si se quita el
    corte. El de "no reintenta dos veces" pasa aunque se quite la marca: el reintento se lanza
    con `next()` dentro del `catchError`, y por estructura no puede repetirse;
  - **la prueba manual con dos pestañas** (logout en una y borrar la cookie `XSRF-TOKEN`)
    queda para el responsable: DS no tenía navegador;
  - pos: 457 tests.
- **`ui/feedback`: estados, toast y estados de carga** (encargo 41a, hecho por Claude en un
  worktree aparte, en paralelo con el 41b):
  - **lib nueva `libs/ui/feedback`** (`@nianva/ui-feedback`, `type:ui`, selectores `ui-*`):
    - `REGISTRO_ESTADOS`: 13 entidades. El estado normal de cada una (el valor por defecto
      de su columna `estado`) no lleva badge, y un estado desconocido se muestra tal cual en
      tono neutro. `registro-estados.spec.ts` lee las migraciones del backend y falla si un
      enum gana o pierde un valor; se probó quitando un estado;
    - `ui-badge`: etiqueta, tono e icono sacados del registro, con los tokens semánticos
      `--nv-*`;
    - `ToastService` y su host se movieron desde `ui-shared`, que los reexporta, así que los
      113 archivos que lo usan no cambian. Ahora descarta el mismo mensaje repetido dentro de
      1.5 s;
    - `ui-skeleton`, sobre `p-skeleton`, con forma `texto`, `bloque` o `circulo` y
      `role="status"`, y `conUmbral()`, que enciende un indicador a los 300 ms y lo apaga en
      el acto;
  - **`nianva/sin-texto-cargando`:** 66 textos en 37 archivos. Quedan 36 en
    `cargando-pendientes.json`, que solo baja y está en CODEOWNERS;
  - **2FA, primer uso,** con el test primero:
    - el QR muestra su skeleton;
    - si la generación fallaba, el formulario "Confirmar" se mostraba sin QR y sin forma de
      reintentar. Ahora se muestra el error con "Reintentar";
    - "Confirmar" muestra su indicador;
    - el generador del QR entra por el token `GENERAR_QR`, para poder simularlo;
    - no se agregó CSS: la línea base sigue en 3374;
  - frontend: ui-feedback 20, pos 461 tests; reglas propias 19; los mismos warnings.
- **Interceptor global de errores** (encargo 41c, hecho por DS):
  - **alcance, medido antes de decidir:** 83 `toast.error` en 56 archivos, casi todos con un
    texto fijo ante cualquier error, y 144 bloques `error:` en 84 archivos. El interceptor
    se queda con los errores técnicos; los 4xx de negocio y de validación siguen en cada
    pantalla hasta la migración;
  - **`erroresInterceptor`** (`core/`, el último en `withInterceptors`):
    - sin conexión (`status 0`), 403 y 5xx → un toast con
      `ToastService.errorTecnico()`; en 5xx incluye el `correlation_id` como "Código de
      soporte" (SEG-11);
    - 401, 419 y los demás 4xx no se tocan, y el error siempre llega al que llamó;
  - **un solo toast (UI-13):** durante 1.5 s después de un error técnico, `ToastService`
    descarta los `error()` de la pantalla, así que los 56 archivos con su propio toast no
    duplican el mensaje;
  - **`ERROR_EN_PANTALLA`** marca las peticiones de las pantallas que muestran el error en
    la página: reset de contraseña, verificación y configuración del 2FA, cambio de
    contraseña y desactivar el 2FA de un usuario;
  - **ajustado en la revisión:**
    - DS había marcado también `UsuarioAdminService.actualizar`, pero esa pantalla solo
      muestra un toast genérico, así que un 500 habría perdido su `correlation_id`. Se le
      quitó la marca;
    - se restauraron los comentarios de `AuthService` y `SeguridadService` que DS había
      borrado;
  - **verificación por mutación:** quitar la ventana de descarte o ignorar la marca hace
    fallar sus tests;
  - frontend: ui-feedback 24, pos 467 tests.
- **`ui/actions`: crear, exportar y acciones por fila** (encargo 42a, hecho por DS en
  paralelo con el 42b):
  - **lib nueva `libs/ui/actions`** (`@nianva/ui-actions`, `type:ui`):
    - `ui-btn-crear`: "Nuevo/Nueva <objeto>", con `ruta` o la salida `(crear)`;
    - `ui-btn-exportar`: "Exportar", con un indicador por `conUmbral()`;
    - `ui-row-actions`: las acciones son solo de icono, porque el tipado no acepta texto;
      `descripcion`, en las propias, va solo en `title` y `aria-label`;
  - **orden y apariencia de `ui-row-actions`:**
    - el componente fija el orden: ver, editar, imprimir, historial, las propias, estado,
      eliminar y anular. También fija los iconos y el tono, que es de peligro en eliminar y
      anular;
    - con más de 3 acciones se muestran 2 y el resto va en un menú ⋮;
    - una acción deshabilitada muestra su motivo en el tooltip y en el `aria-label`, y no
      emite nada;
  - **verificación por mutación, en la revisión:**
    - si el tipo admite una `etiqueta`, la compilación falla (TS2578 del
      `@ts-expect-error`);
    - si se altera el orden, fallan el test de orden y el de salida;
  - DS no mostró los tests fallando antes de implementar;
  - ui-actions: 15 tests.
- **`ui/layout`: registro de navegación, encabezado y estados de página** (encargo 42b,
  hecho por Claude en un worktree aparte, en paralelo con el 42a de DS):
  - **lib nueva `libs/ui/layout`** (`@nianva/ui-layout`, `type:ui`, selectores `ui-*`):
    - el contrato del registro: `EntradaNavegacion` (`clave`, `ruta`, `nombre`, `icono` y,
      opcionales, `permiso` y `feature`), `REGISTRO_NAVEGACION` y `problemaDeNombre()`, que
      comprueba UI-08 y permite siglas como CxC o CRM;
    - `ui-page-header`: nombre e icono por `clave`; no tiene entrada de título, y un test lo
      comprueba. Una clave que no está en el registro falla;
    - `ui-page`: `cargando` muestra un skeleton con la forma de un listado, un detalle o un
      formulario; `error`, el mensaje con "Reintentar"; `listo`, el contenido;
    - `ui-section` y `ui-form-actions`;
  - **registro de la app:** `REGISTRO_NAVEGACION_POS` sale de `NUCLEO_NAV_GROUPS`, el mismo
    menú del sidebar. Así hay una sola fuente;
  - **`registro-navegacion.spec.ts`,** visto fallando primero. Comprueba:
    - los nombres;
    - que no haya claves ni rutas repetidas;
    - que cada entrada lleve a una pantalla con componente, siguiendo redirecciones;
    - que dos entradas no lleven a la misma pantalla;
    - que toda pantalla raíz del shell tenga entrada o una razón en `SIN_ENTRADA`;
  - **lo que encontró:**
    - 8 nombres con mayúsculas a mitad ("Cuentas por Cobrar", "Gift Cards"…). Se corrigieron
      en el registro y, para que coincidan, en los títulos, las migas de pan y siete `<h1>`;
    - "Gastos" no tiene pantalla: redirige a Caja, así que el menú mostraba la misma
      pantalla con dos nombres. **Decisión del responsable:** se quita del menú, porque los
      gastos se registran en Caja. `/gastos` sigue redirigiendo para no romper enlaces;
    - `gift-cards/emitir` y `cotizaciones/crear` no siguen la ruta `/modulo/nuevo`. Quedan
      en `SIN_ENTRADA` hasta la migración;
  - **fuera de este encargo:**
    - el shell responsivo;
    - el título del navegador desde el registro, que implica reescribir más de 100 `title`
      de `app.routes.ts`;
    - los permisos y features de cada entrada;
  - frontend: ui-layout 15, pos 472 tests; los mismos warnings.
- **`ui/data`: tabla tipada, barra de filtros y estado vacío** (encargo 43, hecho por DS en
  paralelo con el 42c):
  - **lib nueva `libs/ui/data`** (`@nianva/ui-data`, `type:ui`):
    - el contrato de API-06: `MetaListado`, `CambioListado` y `parametrosListado()`, que
      arma el query sin vacíos y limita `rows` a 100;
    - columnas tipadas: una unión discriminada por `tipo` (`texto`, `principal` con
      `apoyo`, `dinero`, `cantidad`, `porcentaje`, `fecha`, `fechaHora`, `estado` y
      `acciones`), con `campo: keyof T`, verificado con `@ts-expect-error`;
  - **`ui-tabla`,** sobre `p-table` lazy:
    - formato con `ui/format`, números a la derecha con `tabular-nums` y dinero negativo en
      tono de peligro;
    - `ui-badge` en la columna `estado` y fila inactiva atenuada con "Inactivo";
    - `ui-row-actions` en la columna de acciones, sin clic en la fila;
    - un skeleton de filas en la primera carga, y en una recarga los datos se conservan con
      el indicador (`conUmbral`);
    - `ui-empty` cuando no hay filas, y paginación de 25, 50 y 100;
  - **`ui-filter-bar`** ("Mostrando X–Y de Z" y "Limpiar") y **`ui-empty`**;
  - **corregido en la revisión, con su test primero:**
    - las acciones de la columna eran un arreglo fijo, igual para todas las filas, así que
      no se podía mostrar Activar o Desactivar según la fila ni deshabilitar una acción en
      una fila concreta. Ahora son `(fila) => AccionFila[]`, como pedía el encargo;
    - se agregó el test de que el estado normal no pinta badge;
  - DS no mostró los tests fallando antes de implementar; su reporte no trajo la API ni los
    conteos por proyecto;
  - ui-data: 23 tests.
- **`ui/forms`: inputs y errores por campo** (encargo 44a, hecho por DS en paralelo con el
  43b):
  - **lib nueva `libs/ui/forms`** (`@nianva/ui-forms`, `type:ui`). Todos los inputs son
    `ControlValueAccessor` y respetan `disabled`:
    - `ui-input-dinero`: 2 decimales, sin negativos salvo `permitirNegativo`, con `min` y
      `max`; formato de `ui/format` al salir y número limpio al editar; el valor es
      `number | null`;
    - `ui-input-cantidad`: `decimales` de 0 a 3, con `unidad` como sufijo;
    - `ui-input-password`: botón de ojo con `aria-pressed`;
    - `ui-input-pin` (SEG-12): de 4 a 6 dígitos, sin `input[type=password]`, con teclado
      físico y táctil, `(completo)` y `limpiar()`;
    - `ui-select-filtro`: "Todas" equivale a `null`;
  - **`ui-campo` y errores del servidor:**
    - `ui-campo` lleva la etiqueta, el `*` y el error. Lee el control con `NgControl` y lo
      comparte con los inputs por un token, para evitar la dependencia circular de un CVA
      que inyecta `NgControl`;
    - `aplicarErroresServidor()` usa `erroresValidacion()`, que se agregó a
      `ui-shared/errores`, y `ui-campo` quita el error al editar;
  - **corregido en la revisión, con su test primero:**
    - el `id` del control se armaba solo con el nombre del campo, así que dos formularios
      en la misma página (una pantalla y su modal) repetían `id` y rompían `label for` y
      `aria-describedby`. Ahora lleva un contador;
    - faltaban acentos en los mensajes ("más", "inválido"), y faltaba el comentario de
      `erroresValidacion()`;
  - **verificación por mutación:**
    - si el dinero acepta 3 decimales, falla su test;
    - si el PIN usa `type="password"`, falla el suyo;
  - DS no tenía la salida en rojo previa, y lo dijo;
  - ui-forms: 26 tests.
- **`ui/overlays`, confirm, `ui-alert` y botón de envío** (encargo 44b, hecho por DS en
  paralelo con el mantenimiento de los timeouts):
  - **lib nueva `libs/ui/overlays`** (`@nianva/ui-overlays`, `type:ui`):
    - `ui-modal` (sobre `p-dialog`) y `ui-drawer` (sobre `p-drawer`, desde la derecha);
    - entradas `visible` (`model`), `titulo` y `tamano`, más la salida `(cerrado)`;
    - las acciones van en `[acciones]`, dentro de `ui-form-actions`;
    - se cierran con Escape y con el botón, y el foco vuelve al elemento que los abrió;
    - en pantalla angosta (`PantallaService`) ocupan la pantalla completa;
  - **en `ui/feedback`:**
    - `ConfirmDialogService` y su host se movieron desde `ui-shared`, que los reexporta, así
      que sus 54 usos no cambian;
    - `confirmarEliminacion()` es nuevo y siempre usa el tono de peligro;
    - `ui-alert` cubre los avisos fijos, con `role="alert"` o `role="status"` según el tono;
  - **en `ui/forms`:** `ui-btn-enviar` se deshabilita en el acto y muestra su indicador
    pasado el umbral;
  - **corregido en la revisión:**
    - los overlays daban el ancho con `[style]="estilo()"`. Así, ellos mismos habrían roto
      el lint al quitar `allowBindToStyle`, que es justo la excepción que existen para
      retirar. Ahora usan clases (`claseOverlay()` y `overlays.scss`, sin encapsulación,
      porque PrimeNG pinta el contenedor fuera del componente). Un test comprueba que la
      clase llega al `.p-dialog`;
    - en `eslint.config.mjs`, `no-inline-styles` queda estricta para `libs/ui/**/*.html`,
      con la opción explícita: un override que solo cambia la severidad conserva
      `allowBindToStyle: true`. Se vio fallar en los overlays antes del cambio;
  - **verificación por mutación:** con umbral 0, falla el test del indicador de
    `ui-btn-enviar`;
  - **visto en la revisión:** ESLint corrido a mano desde la carpeta de un proyecto no
    aplica los patrones relativos a `frontend/` (pendientes y overrides). Nx y CI lo corren
    desde la raíz, donde sí se aplican;
  - DS no tenía la salida en rojo previa;
  - ui-overlays 8, ui-feedback 32 y ui-forms 29 tests.
- **Shell responsivo y título del navegador** (encargo 42c, hecho por Claude en un worktree
  aparte, en paralelo con el 43 de DS):
  - **`ui-shell`** (en `ui/layout`, porque stylelint no permite `@media` en `apps/**`):
    - menú, encabezado y contenido. `PantallaService` da la señal `angosta`, por debajo de
      `md`. ui-tokens no se compila como lib, así que el ancho entra por
      `ANCHO_PANTALLA_MD`, y un test lo compara con `breakpoints.md`;
    - en pantalla angosta, el menú sale del flujo y es un panel que abre el botón ☰
      (`aria-expanded`, `aria-controls`). Se cierra al navegar, con Escape, tocando fuera
      o al pasar a pantalla ancha. Mientras está cerrado queda `inert` y `aria-hidden`;
    - el `ShellLayoutComponent` de la app usa `ui-shell` y ya no tiene CSS: la línea base
      bajó de 3374 a 3351 líneas;
    - **corregido tras la prueba del responsable a 375 px:** dentro del panel seguía el
      botón de colapsar del sidebar, que lo dejaba solo con iconos. En pantalla angosta ese
      botón no se muestra y el sidebar se ve siempre completo. Al volver a pantalla ancha se
      respeta otra vez la preferencia de colapsado (`sidebar-pantalla-angosta.spec.ts`,
      visto fallando primero);
  - **`TituloDesdeRegistro`:** una pantalla del menú toma su título del registro
    (`Núcleo · <nombre>`); las demás (detalle y alta) usan el `title` de su ruta;
  - **en la app,** con el test primero (`titulo-de-pantallas.spec.ts`):
    - las entradas `inventario` y `crm` apuntaban a una redirección; ahora van directo a
      `inventario/productos` y `crm/clientes`;
    - se quitaron los 37 `title` de las pantallas del registro. En los reportes, la pestaña
      dice ahora "Antigüedad de CxC" en vez de "Reporte de Cuentas por cobrar", como el
      menú;
  - **fuera de este encargo:** los permisos en el menú. El usuario no trae su lista de
    permisos (cada listado los devuelve en `meta.permisos`), así que va con API-09 en el
    encargo 45;
  - frontend: ui-layout 26 y pos 477 tests; los mismos warnings.
- **Generador `ui-listado`** (encargo 43b, hecho por Claude en un worktree aparte, en
  paralelo con el 44a de DS):
  - **plugin local `@nianva/generadores`** (`frontend/tools/generadores`, proyecto
    `type:core`): se resuelve por su alias en `tsconfig.base.json` y no depende de
    `@nx/devkit`, porque escribe con el `tree` que le pasa Nx;
  - **`pnpm nx g @nianva/generadores:ui-listado`:**
    - opciones: `entidad`, `plural`, `modulo`, `clave`, `endpoint` y `genero`;
    - crea el tipo de la fila, el servicio (`listar()` con el contrato de API-06, usando
      `RespuestaListado<T>`, que se agregó a `ui-data`) y el componente con su spec;
    - la plantilla sigue UI-09: `ui-page-header` con `ui-btn-crear`, `ui-filter-bar` con
      búsqueda, `ui-tabla` con Ver, Editar y Estado por fila, dentro de `ui-page` para el
      error con "Reintentar";
    - no sobrescribe archivos e imprime lo que falta a mano: la ruta, la entrada del
      registro y `nx sync`;
  - **verificación:**
    - 6 tests (`tools/generadores`, nuevo paso de CI "Probar generadores"). Pasan la
      plantilla por las reglas de lint propias, y se comprobó por mutación que el de "no
      sobrescribe" falla si se quita la protección;
    - se generó una pantalla real en un módulo temporal: con `nx sync`, `pos` pasó lint,
      build y test, con 3 tests generados más (480). Después se borró;
  - `.claude/CLAUDE.md` §6 dice cómo crear un listado nuevo.
- **Mantenimiento: timeouts de los specs de `pos` bajo carga** (hecho por Claude en un
  worktree aparte, en paralelo con el 44b de DS):
  - **síntoma:** en casi cada corrida completa fallaban entre 5 y 10 specs de detalle y de
    listado, y al correrlos solos pasaban siempre;
  - **medición:**
    - sin carga, ningún test pasa de 1.5 s y solo 5 pasan de 1 s. Son los primeros tests de
      los specs que montan `RecordTabs` y PrimeNG;
    - el costo está en el `beforeEach` asíncrono (`compileComponents`);
    - con la máquina cargada (run-many en paralelo, el servidor de desarrollo u otra sesión
      corriendo tests), ese paso llegó a 5–11 s;
    - los fallos encajan con los dos límites por defecto de Vitest: `testTimeout` de 5 s
      (fallos de 5.5–6.5 s) y `hookTimeout` de 10 s (fallos de 10–11 s, que Vitest atribuye
      al primer test);
  - **arreglo:**
    - `apps/pos/vitest.config.mts` con `testTimeout: 15000` y `hookTimeout: 30000`,
      conectado con `runnerConfig` en el target `test`;
    - se comprobó que el builder lee el archivo: con 1 ms fallaron los specs en masa;
    - con los valores reales pasan los 477 tests y la corrida completa de los 9 proyectos;
  - **no se pudo reproducir a voluntad,** ni con tres corridas de `pos` en simultáneo. El
    margen cubre el peor caso observado (11.3 s).
- **`GET /api/v1/sesion` y el menú por permisos** (encargo 45a, hecho por Claude en un
  worktree aparte, en paralelo con el 47 de DS):
  - **backend, con el test primero** (`Nucleo/SesionTest`, 11 tests):
    - `GET /sesion` devuelve el usuario (con `UsuarioResource`, la misma forma que `/user`),
      la sucursal, los permisos, los módulos activos y la configuración regional;
    - **permisos:** `Usuario::nombresPermisos()` es nuevo y lista los nombres ordenados; el
      superadmin recibe todos, igual que en `tienePermiso()`;
    - **módulos:** salen de `configuracion_tenant.modulos_activos` con
      `ModuloActivo::activos()`, extraído del middleware para que el menú y el `modulo:`
      apliquen la misma regla. La columna `features` del plan existe pero nada la lee; los
      planes y sus límites son de la Fase 7;
    - **regional:** `moneda` y `zona_horaria` de la configuración del tenant, y `locale`
      derivado de `tenants.pais` (no hay columna de locale);
    - `terminal` y `perfil_giro` van en `null`: no existen todavía (Fase 4 y Fase 7);
    - va fuera de `two-factor.confirmed`, como `/user`, y está en `EXENTAS` de
      `RutasConPermisoTest`;
    - la lógica está en `Aplicacion/Sesion/ObtenerSesion` y la forma en
      `Nucleo/Dtos/SesionDto`, para que Scramble infiera el esquema completo;
      `docs/api/openapi.json` se regeneró;
    - se agregaron `@property` a `Sucursal`, `Permiso` y `ConfiguracionTenant`, y genéricos a
      las relaciones de `Usuario`. La línea base de PHPStan bajó de 1384 a 1379;
  - **frontend:**
    - `AuthStateService.initialize()` pide `/sesion` en vez de `/user`;
    - `SesionActualService` guarda la sesión en señales;
    - `CargaSesionService` la pide tras el login o el 2FA, que solo traen el usuario;
    - el interceptor de 401 también exime `/sesion`;
    - `FORMATO_REGIONAL` toma la moneda, la zona horaria y el locale de la sesión, con
      getters (`provideFormatoRegionalDeSesion`);
    - el menú oculta las entradas sin permiso o con su módulo apagado, y los grupos que
      quedan vacíos. Cada entrada declara el `permiso` del GET con el que carga su
      pantalla, y un test lee el seeder y `ModuloActivo` del backend para que no haya
      erratas;
    - verificación por mutación: si se ignora el módulo, fallan dos tests;
  - **el menú solo oculta:** la autoridad sigue siendo el backend;
  - backend 691 tests (11 nuevos); pos 496 (19 nuevos).
- **`ui/report`: plantilla de reporte** (encargo 47, hecho por DS en paralelo con el 45a):
  - **lib nueva `libs/ui/report`** (`@nianva/ui-report`, `type:ui`):
    - `ui-report`: encabezado (`ui-page-header`) con `ui-btn-exportar`, estados con
      `ui-page` y espacios `[filtros]`, `[kpis]`, `[grafica]` (sin hueco si no viene) y
      `[detalle]`. No calcula cifras: llegan de la capa de métricas (ARQ-09, Fase 6);
    - `ui-report-filtros`: rango de fechas en `YYYY-MM-DD` sin desfase de zona, y sucursal
      con selector solo con `puedeElegirSucursal`;
  - **en `ui/feedback`:** `ui-kpi`, con el formato de `ui/format` y la variación con tono,
    flecha y texto para lectores de pantalla;
  - **en `ui/data`:** `ui-tabla` acepta `totales` y pinta una fila de pie. Sin `totales` no
    cambia nada;
  - **corregido en la revisión, con su test primero (SEG-02):** sin `sucursales.todas` y sin
    `sucursalUsuario`, el filtro tomaba la primera sucursal de la lista como la del usuario,
    y mostraba y enviaba una ajena. Ahora muestra "Tu sucursal" y manda `null`, para que el
    backend use la del usuario (`SucursalOperacion::paraFiltro`);
  - **pendiente para la Fase 6:** la librería de gráficas (no hay ninguna instalada), la
    capa de métricas, el generador `ui-reporte` y migrar los 4 reportes;
  - DS no tenía la salida en rojo previa;
  - ui-report 11, ui-feedback 37 y ui-data 25 tests.
- **Tipos generados desde OpenAPI** (encargo 45b, hecho por Claude en un worktree aparte, en
  paralelo con el 46 de DS):
  - **lib nueva `libs/api-contrato`** (`@nianva/api-contrato`, `type:core`, sin código en
    ejecución):
    - `src/lib/openapi.ts` lo genera `scripts/generar.mjs` con openapi-typescript 7.13.0 y
      `rootTypes`, así que cada esquema se exporta con su nombre (`SesionResource`,
      `GastoResource`);
    - `RespuestaDe<ruta, metodo>` da el cuerpo de la respuesta 200 (o 201) con su `data`, y
      `CuerpoDe<ruta, metodo>` el de la petición. Sus tests de tipos los corre `tsc` en el
      target `test`;
    - el paso de CI "Verificar tipos del contrato" (`generar.mjs --check`) completa la cadena:
      el backend comprueba `openapi.json` contra el código y el frontend sus tipos contra
      `openapi.json`;
  - **regla `respuesta-del-contrato`:** el tipo de `http.get/post/put/patch/delete` sobre
    `urlApi(...)` sale de la lib; rechaza interfaces a mano, objetos literales y llamadas sin
    tipo. Las rutas de `urlSesion` no están en la especificación y quedan fuera. Hay 40
    archivos (145 llamadas) en `contrato-pendientes.json`, que solo baja; salen con la
    migración de pantallas;
  - **piloto:** `auth.service` completo (`/sesion`, `/user` y 2FA) y `gasto.service`;
    `Usuario`, `Sesion` y `Gasto` son alias de los esquemas generados;
  - **bug encontrado por el contrato, con su test primero:** `me()` tipaba `/user` como el
    usuario suelto, pero la respuesta viene en `data`. Nadie lo llama desde el 45a;
  - `UsuarioResource` anota `roles` como `list<string>`: Scramble no infiere `pluck` y el
    contrato decía `unknown[]`;
  - verificación por mutación: con `RespuestaDe = any`, tsc da 4 errores; si la regla acepta
    objetos literales, falla su test;
  - api-contrato 9 tests, reglas propias 32 (7 nuevos), pos 497 (1 nuevo); backend 691.
- **Catálogo visual con Playwright y axe** (encargo 46, hecho por DS en paralelo con el 45b):
  - **`apps/catalogo-ui`:** una ruta por lib de `libs/ui`, con sus variantes y estados, datos
    fijos y sin backend. Sin estilos propios: su base global vive en
    `libs/ui/tokens/src/styles/catalogo.css`. Tema por interruptor o `?tema=oscuro`, con su
    propio `TemaService` (misma clave y clase que el de `pos`);
  - **`apps/catalogo-ui-e2e`** (Playwright 1.64.1 y @axe-core/playwright 4.14.0, solo
    Chromium), corre con `nx e2e catalogo-ui-e2e`, fuera de `run-many -t test`:
    - 54 capturas de página completa: 9 rutas × claro y oscuro × 375, 768 y 1280 px, con
      `maxDiffPixels: 20`;
    - 21 pruebas de accesibilidad: axe WCAG 2 A y AA por ruta y tema, foco visible con Tab y
      `aria-label` en los botones de solo icono;
    - verificado por mutación: con otro color de fondo falla la captura, y sin el
      `aria-label` de `ui-row-actions` falla la prueba de iconos;
  - **capturas:** solo se versionan las de Linux (`{platform}` en la ruta). No hay Docker
    local, así que salen de CI: si falta una, el job "Catálogo visual" la escribe, falla y
    sube el artifact `catalogo-capturas-linux` para versionarla. El workflow manual
    `catalogo-snapshots.yml` las regenera cuando un cambio visual es intencional (solo se
    puede lanzar una vez que está en `master`);
  - **correcciones de accesibilidad en `libs/ui`** (axe falló primero en 15 pruebas):
    primario 600 en vez de 500, superficies del oscuro de PrimeNG con la escala correcta (la
    anterior estaba invertida), botones de severidad con fondo AA, `ui-badge` con 5% de
    tono, fila inactiva a 0.9, `ui-alert` y sufijo de cantidad con tokens semánticos,
    `role="img"` en la variación de `ui-kpi` y `tabindex="0"` en el contenido de
    `ui-shell`;
  - **corregido en la revisión, con su test primero:**
    - los botones de severidad tenían el mismo fondo en reposo, hover y activo; ahora el
      hover y el activo lo oscurecen con `color-mix` (`primeng-preset-severidades.spec.ts`);
    - el foco visible solo existía en la hoja del catálogo, así que el e2e no decía nada de
      `pos`. Ahora está en `foco.css`, que cargan las dos apps (`foco-compartido.spec.ts`);
    - el `.gitignore` vuelve a excluir todo `__screenshots__/` salvo el del catálogo;
    - el presupuesto inicial del catálogo, una herramienta interna, sube a 1 MB de aviso;
  - **corregido al revisar las primeras capturas de Linux** (no se versionaron):
    - medían 900 px: en `ui-shell` se desplaza `<main>`, no la página, y `fullPage` solo
      tomaba la ventana. El test quita ese scroll antes de capturar;
    - el menú eran enlaces sueltos que en escritorio salían en una línea y empujaban el
      contenido a la mitad derecha. Ahora es un `p-menu`;
    - el aviso de licencia de PrimeNG tapaba contenido; el test lo oculta;
    - `maxDiffPixelRatio: 0.01` sobre páginas de hasta ~3 millones de píxeles dejaba pasar
      un cambio del tamaño de un botón. Con `maxDiffPixels: 20`, pintar de rojo el texto de
      un badge (~125 píxeles) hace fallar la captura; con la tolerancia anterior pasaba;
  - **para revisar en el catálogo:** el badge al 5% casi no se tiñe y la fila inactiva a 0.9
    casi no se distingue. Si no convencen, la salida es oscurecer los tokens `*-texto`;
  - ui-tokens 28, ui-feedback 38 y ui-layout 27 tests; e2e 75.
- **Responsivo en `libs/ui`** (encargo 48a, hecho por DS; desde aquí, los encargos que
  quedan de la Fase 2 son de DS, uno a la vez):
  - **`ui-tabla` en tarjetas** por debajo de `md` (`PantallaService`, sin `@media`): una
    tarjeta por fila, con la columna principal como título, las demás como pares
    etiqueta–valor con el mismo pipe y badge, y las acciones al pie. Tiene skeleton de
    tarjeta, fila inactiva, tarjeta de totales, paginador propio y orden con un selector.
    Desde `md` no cambia nada, ni la API pública;
  - **e2e `responsivo.spec.ts`:** las 9 rutas del catálogo, a 375, 768 y 1280 px, no se
    desbordan. Antes, `/data` medía 518 px a 375. El corte de "Exportar" en
    `ui-page-header` venía de ese desborde;
  - **corregido en la revisión, con el test primero:**
    - el e2e comparaba `<main>` contra la ventana, pero desde `md` el menú ocupa ~200 px:
      un desborde dentro de `main` pasaba. Ahora lo compara contra su propio ancho;
      verificado con un `ui-kpi` de 700 px (falla "main 700px > 568px");
    - en tarjetas, cambiar el orden conservaba la página; ahora vuelve a la 1, como
      `p-table`;
    - el selector de orden tenía un `id` fijo, que se repetía con dos tablas en la
      pantalla; ahora es único por instancia;
    - DS quitó los acentos y parte del detalle de las filas UI-04 y UI-14 de
      `SEGUIMIENTO_FASES.md`; se restauraron;
    - en CI, `/data` a 768 px se desbordaba solo en Linux (main 582 > 568): la fuente de
      reserva es más ancha, y `ui-section`, un grid sin columnas, tomaba el ancho mínimo de
      la tabla. Ahora `ui-section` usa `minmax(0, 1fr)` y la tabla se desplaza dentro de su
      contenedor (`ui-tabla__desplazable`). Un caso del e2e con fuente ancha lo reproduce
      en cualquier plataforma;
  - verificado por mutación: sin el modo tarjeta fallan 3 tests unitarios y el e2e de
    `/data` a 375;
  - ui-data 31 tests (6 nuevos); e2e 102 (27 nuevos).
- **Inactividad de sesión por tenant** (encargo 48b, hecho por DS):
  - `configuracion_seguridad.minutos_inactividad` (30 por defecto, entre 5 y 480), editable
    en la configuración de seguridad. Vive en Nucleo, junto a los días de dispositivo
    confiable, para no sumar dependencias entre módulos;
  - el middleware `ExpirarSesionInactiva` (grupos `web` y `api`, después de la sesión y de
    `ResolveTenant`) guarda el instante de la última petición. Si se pasa el límite, cierra la
    sesión y lanza `SesionInactivaException` (401, `sesion_inactiva`). El superadmin usa
    30. `AuthController::autenticar()`, que también usa el 2FA, reinicia el plazo;
  - cierra la sesión quitando la clave del guard y migrando la sesión, no con `logout()`,
    que en la pila de pruebas devolvía 200. Como no se usa "recordarme" (ningún `remember`),
    es equivalente;
  - `SESSION_LIFETIME` sube a 480 para que Laravel no corte antes que el tenant. El frontend
    no tiene peticiones periódicas que mantengan viva la sesión;
  - frontend: el interceptor pasa el motivo a `SesionEntrePestanasService`, que lo propaga a
    las otras pestañas, y el login muestra "Tu sesión se cerró por inactividad." con
    `?aviso=inactividad`;
  - **por PRO-01**, el request conserva el valor actual si no llega el campo, porque
    `TrustedDeviceTest` no lo manda. Por la misma razón, el formulario muestra el campo solo
    si la configuración lo trae (el GET siempre lo trae);
  - **corregido en la revisión, con el test primero:** el login leía el aviso del `snapshot`.
    Si otra pestaña expiraba con esta ya en `/login`, Angular reutilizaba el componente y el
    aviso no aparecía. Ahora lo lee de `queryParamMap` (`login-aviso-reactivo.spec.ts`);
  - verificado por mutación: con un límite fijo de 120 fallan 3 tests; si no se renueva el
    instante, 1;
  - backend 703 tests (12 nuevos), pos 504 (7 nuevos); la línea base de PHPStan bajó 2
    entradas.
- **Symfony 7.4.23** (2026-11-04): `composer audit` empezó a fallar en todas las ramas por 6
  avisos de `symfony/http-foundation`, `http-kernel` y `routing`. Se subieron de 7.4.22 a
  7.4.23 en un PR aparte, y el 48b se rebasó encima.
- **e2e con backend y XSS** (encargo 48c, hecho por DS):
  - **decisión del responsable:** "dos impresiones seguidas" (SEG-06) y "venta a 375 px"
    (UI-04) pasan a la Fase 4, porque hoy no hay impresos (UI-12) y el TPV se rehace allí.
    Con eso, SEG-06 y UI-04 de la Fase 2 quedan en Hecho;
  - **`apps/pos-e2e`** (Playwright):
    - levanta el backend real con `php artisan serve` sobre una SQLite nueva, sembrada con
      `EscenarioAbarrotesSeeder`, y el build de `pos` con su `config.json` apuntando a él;
    - Sanctum SPA, la sesión y CORS se configuran solo con variables de entorno, sin tocar
      `config/`;
    - el login va por la pantalla real (`iniciarSesion`). El vendedor del escenario recibe,
      solo en esa SQLite, los permisos para crear inventario;
  - **XSS (SEG-04):** un producto y un cliente llamados
    `<img src=x onerror="window.__xss=1">Producto <b>prueba</b>` se ven literales, sin nodos
    ni ejecución, en el listado y el detalle de productos, la búsqueda del TPV y el listado
    de clientes. Verificado por mutación: con `[innerHTML]` en el detalle, falla;
  - job de CI "e2e con backend";
  - el catálogo ya no dice que `ui-tabla` no tiene modo tarjeta;
  - **corregido en la revisión:** el backend de prueba usaba el puerto 8000 y se reutilizaba
    si ya había uno levantado, así que en local habría escrito el producto con XSS en la base
    de desarrollo. Ahora usa el 8100 y nunca se reutiliza. Además, `backend-server.mjs`
    respetaba `DB_DATABASE` del entorno antes de correr `migrate:fresh`; ahora siempre usa
    su propia SQLite.
- **Revisión del catálogo por el responsable (UI-14, 2026-11-04):** en claro, todo bien. En
  oscuro hubo tres fallas de contraste, que corrigió el **encargo 48d** (hecho por DS):
  - **botones nativos de demostración** del catálogo, sin `color-scheme`: pasan a `p-button`
    y los tokens declaran `color-scheme: light` y `color-scheme: dark`;
  - **campo deshabilitado:** 5 usos del primitivo `--nv-color-surface-100`, claro en los dos
    temas, en `ui-input-dinero`, `ui-input-password`, `ui-input-pin` y `ui-btn-enviar`.
    Ahora usan los semánticos nuevos `--nv-deshabilitado-fondo` y `-texto` (6.92:1 en
    claro, 6.97:1 en oscuro), igual que `ui-input-cantidad`;
  - **para que no se repita:** stylelint prohíbe `var(--nv-color-*)` en `libs/ui` salvo en
    `libs/ui/tokens`, verificado por mutación. axe no lo había detectado porque excluye los
    controles deshabilitados; un e2e nuevo mide el contraste del campo deshabilitado en los
    dos temas (antes daba 1.36:1 en oscuro);
  - API-09 pasa a Hecho: `terminal` va a SEG-12 de la Fase 4, y `perfil_giro` y los límites
    del plan a una fila API-09 nueva en la Fase 7;
  - ui-tokens 30 tests; e2e del catálogo 112.
- **Decisión sobre PrimeNG (2026-11-04):**
  - PrimeNG 22 exige una licencia PrimeUI. La 21 era MIT, pero solo soporta Angular 21.
  - El responsable elige cambiar a una librería MIT. Entre Angular Material y Spartan, se
    recomienda **Angular Material + CDK**:
    - sale con cada versión de Angular (la 22.2.6 acepta Angular 22 y 23);
    - su tema se arma con variables CSS desde nuestros tokens, con SCSS;
    - trae tabla, paginador, autocomplete, datepicker, diálogo y menú.

    Spartan exige Tailwind ≥ 4, y su capa visual es código con clases de Tailwind, lo que
    choca con UI-01.
  - El cambio va dentro de `libs/ui` **antes** de migrar las pantallas: encargos 49a (tema
    desde los tokens) y 49b en adelante (una lib por PR).
  - PrimeNG se queda en las pantallas viejas hasta que migren.
- **Angular Material con el tema desde los tokens** (encargo 49a, hecho por DS):
  - `@angular/material` y `@angular/cdk` 22.2.5, en versión exacta, con peer de Angular 22
    y 23;
  - el generador de tokens produce `libs/ui/tokens/src/styles/material.scss`, con su
    `--check`. Usa M3 para la estructura y asigna cada rol `--mat-sys-*` a un semántico
    `--nv-*`, así que el oscuro sale solo. El mapa completo está en el README de
    `libs/ui/tokens`;
  - lo cargan `pos` y el catálogo desde `project.json`. Convive con PrimeNG sin cambiar sus
    componentes;
  - la ruta nueva `/material` del catálogo tiene botones, campo, select, checkbox, tabla con
    paginador, diálogo, menú y snackbar. Su e2e propio (13 tests) cubre capturas, axe, foco,
    desborde y contraste del campo deshabilitado;
  - **corregido en la revisión, con el test primero:** `scrim`, `shadow` y `neutral10`
    apuntaban a `--nv-texto`, que en oscuro es casi blanco: las sombras de diálogos y menús
    salían claras. Ahora apuntan al semántico nuevo `--nv-sombra`, casi negro en los dos
    temas (`material-sombra.spec.ts`);
  - **pendiente para el 49g:** el paginador de Material está en inglés ("Items per page");
    hace falta un `MatPaginatorIntl` en español;
  - ui-tokens 36 tests; e2e del catálogo 125.
- **De PrimeNG a Material en `libs/ui`, por etapas** (encargos 49b a 49g, hechos por DS con
  un solo prompt). DS hace una etapa, la reporta y se detiene. PRO-01 está autorizado por el
  responsable solo así: primero los specs de comportamiento, que pasan con PrimeNG; luego el
  cambio; al final se retiran los specs acoplados a PrimeNG, listados, con la etiqueta
  `pro-01-autorizado`.
- **49b · `ui/feedback`:**
  - `ToastService` usa `MatSnackBar` con un contenido propio: `role="alert"` en los errores y
    `status` en lo demás, con tonos por tokens. `ConfirmDialogService` usa un diálogo de
    Material propio, con el foco en "Cancelar" y "Eliminar"/"Anular" en tono de peligro.
    `ui-skeleton` es CSS propio y respeta `prefers-reduced-motion`. Los hosts
    (`nucleo-toast-host`, `nucleo-confirm-dialog-host`) se conservan vacíos para `pos`;
  - `ui/feedback` no importa `primeng`, y ESLint se lo prohíbe;
  - **retirados (PRO-01):** `toast.service.spec.ts`, `confirm-dialog.service.spec.ts` y
    `apps/pos/.../errores.interceptor.spec.ts`, que observaban `MessageService` y
    `ConfirmationService`;
  - **corregido en la revisión:**
    - DS borró los 3 archivos completos, y con ellos se perdieron casos que no dependían de
      PrimeNG:
      - del toast, 6 de 8: la duración por tipo, la ventana de duplicados y la ventana
        técnica de UI-13;
      - del interceptor, el status 0, el 403, el 503 y las URLs ajenas.

      Se recuperaron en `toast-reglas.spec.ts` (8) y `errores-interceptor-casos.spec.ts` (4).
      También se recuperó el tono de peligro del botón de aceptar, en
      `confirm-dialog-tono.spec.ts` (2).
      Las mutaciones fallan: sin el descarte de duplicados falla 1 caso, y sin la ventana
      técnica falla otro. El caso de duplicados que escribió DS contaba texto en el DOM, y
      `MatSnackBar` muestra un solo aviso a la vez: pasaba aunque se quitara el descarte;
    - `ui-skeleton` conservaba un elemento `p-skeleton` con `CUSTOM_ELEMENTS_SCHEMA`, solo
      para que siguiera pasando un spec viejo. Ese esquema desactivaba la validación de la
      plantilla. Ahora es un `span.ui-skeleton__barra`, y los 3 casos que buscaban
      `p-skeleton` pasaron a `skeleton-barras.spec.ts`;
    - **el skeleton desaparecía en claro**: usaba `--nv-fondo-elevado`, que en claro es
      blanco, así que dentro de una tarjeta blanca no se veía. No lo detecté en la revisión.
      Lo notó el responsable porque ningún check falló, y se corrigió en un PR aparte
      (`fix/skeleton-carga`) después de fusionar el #70. Ahora usa el semántico nuevo
      `--nv-carga` (`#cbd5e1` en claro y `#334155` en oscuro), con un contraste de al menos
      1.3 contra el fondo y la superficie (`skeleton-carga.spec.ts`);
    - **la regresión visual no detectaba cambios sutiles de color:** además de
      `maxDiffPixels`, Playwright compara cada píxel con un umbral de color (0.2 por
      defecto), y el blanco en vez de gris cabía en ese margen. El catálogo pasa a
      `threshold: 0.05`. Con el skeleton blanco de vuelta, la captura de `/feedback` falla
      (más de 60 mil píxeles distintos); antes pasaba.
- **49c · botones, menú y tooltip:**
  - `p-button`, `p-menu` y `pTooltip` pasan a `matButton`, `matIconButton`, `mat-menu` y
    `matTooltip` en:
    - `ui-btn-crear`, `ui-btn-exportar` y `ui-row-actions`;
    - el "Reintentar" de `ui-page`;
    - el "Limpiar" de `ui-filter-bar` y de `ui-report-filtros`;
  - el catálogo pasa su navegación a `mat-nav-list`;
  - `ui/actions` y `ui/layout` ya no importan `primeng`. `ui/data` y `ui/report` tienen
    prohibidos `primeng/button`, `primeng/menu` y `primeng/tooltip`; la tabla y el datepicker
    llegan en el 49f y el 49g;
  - **retirado (PRO-01):** el caso de `row-actions.component.spec.ts` que buscaba la clase
    `p-button-danger`. El tono de peligro queda cubierto por `row-actions-behavior.spec.ts`.
    DS lo retiró sin detenerse a preguntar, como pedía el prompt, así que este PR también
    necesita la etiqueta `pro-01-autorizado`;
  - **corregido en la revisión:** DS puso los estilos de la navegación en un bloque `styles`
    de `app.ts`, que `ui-baseline` no cuenta y que va contra UI-16. Pasaron a `catalogo.css`
    sin cambiar ninguna captura;
  - **revisado y sin problema:** el botón de eliminar del catálogo se ve gris porque está
    deshabilitado, y se aplica `:disabled`. Falta que el catálogo muestre una acción de
    peligro habilitada; se agrega cuando se toque `/actions`.
- **49d · `ui/overlays`:**
  - `ui-modal` pasa a `MatDialog`, con el contenido proyectado mediante un `ng-template`;
  - `ui-drawer` pasa a `MatDrawer`, dentro de un contenedor fijo con `pointer-events: none`,
    para no tapar la página cuando está cerrado;
  - se mantienen `sm`, `md` y `lg`, la pantalla completa en pantalla angosta y la API
    pública;
  - `ui/overlays` no importa `primeng`, y ESLint se lo prohíbe;
  - **retirados (PRO-01):** DS volvió a borrar `modal.component.spec.ts` y
    `drawer.component.spec.ts` completos sin detenerse a preguntar. Sus 8 casos quedaron
    reescritos con el mismo nombre en `modal-behavior.spec.ts` y `drawer-behavior.spec.ts`
    (9 casos), así que la cobertura se mantiene. El PR necesita `pro-01-autorizado`;
  - **corregido en la revisión, con un e2e primero** (`overlays-teclado.spec.ts`, 3 casos
    que fallaban). Los specs unitarios no veían estos errores porque no corren en un
    navegador real; se midió con Playwright:
    - Escape con el foco dentro del drawer no lo cerraba;
    - un solo Escape cerraba a la vez el modal y el drawer de abajo, porque el drawer
      escuchaba Escape en todo el documento. Ahora lo escucha en el propio drawer
      (`disableClose`, `keydown.escape`, y `backdropClick` para el velo);
    - el drawer no tenía rol ni nombre accesible. Ahora tiene `role="dialog"`,
      `aria-modal` y `aria-labelledby` al título;
    - el caso de Escape del spec de DS mandaba el evento al documento, que es lo que estaba
      mal. Ahora lo manda desde el drawer.
  - **corregido al revisar las capturas de Linux del artifact** (`overlays-forma.spec.ts`,
    4 casos, y un caso nuevo en `material-sombra.spec.ts`, vistos fallando):
    - el contenido del modal quedaba pegado al borde y el botón Cerrar salía recortado,
      porque la superficie de `MatDialog` no tiene padding (lo ponen `mat-dialog-title` y
      `mat-dialog-content`, que no se usan). `.ui-modal` lleva `--nv-spacing-6`, como el
      drawer;
    - el velo del drawer salía gris claro en oscuro. Material solo usa `neutral-variant20`
      para ese velo, y apuntaba a `texto-suave`; ahora apunta a `--nv-sombra`;
    - **no es error:** el drawer `lg` ahora sí mide 768 px; con PrimeNG se ignoraba el
      tamaño.
- **49e · `ui/forms`:**
  - `ui-select-filtro` pasa a `mat-select` dentro de un `mat-form-field` outline;
  - `ui-btn-enviar` usa `matButton="filled"`, con la misma forma de píldora que los demás
    botones;
  - `ui/forms` no importa `primeng`, y ESLint se lo prohíbe;
  - **retirado (PRO-01):** DS borró `select-filtro.component.spec.ts` aunque el prompt no lo
    autorizaba en el 49e y solo usaba `providePrimeNG()` como provider. Sus 2 casos quedaron
    con las mismas aserciones en `select-filtro-behavior.spec.ts` (3 casos). El PR necesita
    `pro-01-autorizado`;
  - **corregido en la revisión, con los tests primero** (`select-filtro-campo.spec.ts`, 3
    casos, y el e2e `select-filtro.spec.ts`, 2 casos, vistos fallando):
    - "Todas" (`null`) no se mostraba y el selector se veía vacío: MatSelect trata `null`
      como sin valor si no se activa `canSelectNullableOptions`;
    - el error de `ui-campo` no se anunciaba: MatSelect pisa `aria-invalid` con su propio
      estado, y `mat-form-field` reescribe `aria-describedby`. Ahora van por sus entradas
      (`errorStateMatcher` y `aria-describedby`);
    - el nombre accesible venía de un `ariaLabel` con "Filtro" por defecto, que pisaba la
      etiqueta real. `label[for]` no nombra un `div` con `role="combobox"`, así que
      `ui-campo` expone `etiquetaId` y el selector usa `aria-labelledby`. `ariaLabel`
      queda opcional, sin valor por defecto, solo para usarlo fuera de `ui-campo`;
    - medía 56 px y quedaba desalineado de los inputs de al lado en la barra de filtros
      del reporte. Ahora tiene el mismo alto y tamaño de texto que los inputs nativos; para
      alcanzar la flecha de MatSelect, el componente va sin encapsulación.
- **49f · `ui/report`:**
  - el periodo de `ui-report-filtros` pasa de `p-datepicker` a `mat-date-range-input` con
    `mat-date-range-picker`;
  - `FechaISOAdapter` (es-MX, `YYYY-MM-DD`) arma las fechas con componentes locales, así que
    no hay desfase de zona. Se probó en el navegador con America/Mexico_City y Asia/Tokyo,
    escribiendo y con el calendario;
  - ESLint prohíbe `primeng` en el código de `ui-report`, pero no en sus `*.spec.ts`, que aún
    usan `providePrimeNG()` como provider; se quita en el 49g. `primeng` sigue en sus
    `peerDependencies` por lo mismo;
  - DS se detuvo a preguntar antes de tocar specs (eran de `ui-data`, del 49g) y no retiró
    ninguno;
  - **corregido en la revisión, con los tests primero** (`material-contenedores.spec.ts`,
    2 casos, y el e2e `report-periodo.spec.ts`, 2 casos):
    - el rango no se veía en el calendario: `primary-container` apuntaba a
      `fondo-elevado`, igual que la superficie. Nuevo token semántico `primario-suave`
      (claro `#bfdbfe`, oscuro `#1e40af`). Material también lo usa en el FAB, el avatar de
      lista y el `slide-toggle`, que hoy no se usan;
    - el periodo medía 56 px, con la etiqueta flotando dentro del borde. Ahora la etiqueta
      va encima, como Sucursal, y nombra el grupo con un id único por instancia; el campo
      tiene la misma densidad que `ui-select-filtro`. DS hacía pasar el e2e del 49e
      agrandando el input interno, que era lo que medía ese test;
    - **PRO-01, autorizado por el responsable:** en `select-filtro.spec.ts` (49e) solo
      cambió el locator del periodo, del primer `input` a la caja del campo de Material.
      Mismo nombre, mismas aserciones y la misma tolerancia.
- **49g · `ui/data` y cierre de PrimeNG en `libs/ui`:**
  - `ui-tabla` pasa de `p-table`/`p-paginator` a `mat-table`, `matSort` y `mat-paginator`.
    `PaginadorEs` (`MatPaginatorIntl`) está en español;
  - ningún archivo de `libs/ui` importa `primeng`: ESLint lo prohíbe en todo `libs/ui/**`,
    specs incluidos. `primeng` sale de los `peerDependencies` de `ui-data` y `ui-report`, y
    `providePrimeNG()` de los specs de `ui-report`;
  - **excepción documentada:** `libs/ui/tokens/src/lib/primeng-preset.ts` (importa
    `@primeuix/themes`, no `primeng`) se queda mientras `apps/pos` use PrimeNG en sus
    pantallas viejas;
  - **el catálogo ya no carga PrimeNG** (`providePrimeNG`, `MessageService`,
    `ConfirmationService`), y su peso inicial baja a 498.50 kB. Desaparece el aviso
    "Invalid PrimeUI License" del catálogo;
  - **dependencia escondida encontrada al quitarlo:** PrimeNG inyectaba
    `.pi { font-size: var(--p-icon-size) }` (14 px) y sin él fallaban 60 capturas por el
    tamaño de los iconos. `libs/ui/tokens/src/styles/iconos.css` fija `.pi` a
    `--nv-font-size-base` en las dos apps; lo cubre el e2e `iconos.spec.ts`, visto fallando.
    Las 60 capturas pasan sin actualizarse;
  - **retirados (PRO-01, autorizado; etiqueta `pro-01-autorizado`):** los 18 casos
    acoplados a PrimeNG de `tabla.component.spec`, `tabla.tarjetas.spec`,
    `tabla.tarjetas-orden.spec` y `tabla.totales.spec`. Quedan con el mismo nombre en los
    `tabla-*-behavior.spec.ts`, salvo uno;
  - **corregido en la revisión, con los tests primero:**
    - "mapea el evento lazy a CambioListado" cubría la conversión de posición a página y
      el orden descendente, y su reemplazo solo probaba el orden ascendente en la página 1.
      `tabla-paginacion.spec.ts` (3 casos) prueba la frontera entre MatPaginator, que
      cuenta desde 0, y `CambioListado`, que cuenta desde 1. Se verificó con dos
      mutaciones;
    - el paginador había perdido los botones de primera y última página
      (`showFirstLastButtons`), y matSort describía cada encabezado como "Sort", en
      inglés. Ahora dice "Ordenar por <columna>" (`tabla-controles.spec.ts`, 2 casos);
    - la flecha de las columnas ordenables solo aparecía al pasar el mouse; ahora se ve
      siempre, atenuada mientras la columna no está ordenada (e2e `tabla-orden.spec.ts`).
      Para alcanzarla, `ui-tabla` va sin encapsulación; sus clases ya llevaban el prefijo
      `ui-tabla__`.
- **Serie 50 · migración de las pantallas de `apps/pos` (decidida el 2026-11-06):**
  - son 110 componentes: 97 en 22 módulos y 13 fuera (`auth`, `perfil`, `shell`, `demo`).
    Hay 216 archivos con PrimeNG y 83 specs que usan `providePrimeNG()`;
  - **decisiones del responsable:**
    - al final no queda ninguna dependencia de PrimeNG ni de otra librería de pago;
    - los módulos congelados (`delivery`, `payroll`, `prestamos`) se migran solo lo
      necesario para quitar PrimeNG;
    - `tpv` y `reportes` se rediseñan en la Fase 4 y la Fase 6; en el cierre (50n) solo se
      les quitan los `p-*`;
  - **reparto:** DS hace 50b a 50h, módulos de catálogo de hasta unos 8 componentes, hasta
    que se le acaben los tokens. Claude hace 50a (preparación), 50i (shell y perfil), 50j
    (`auth`) y 50n (cierre). Codex hace 50k a 50m (inventario 2, apartados y devoluciones,
    saldos) cuando cierre ARQ-04, y 50g y 50h si a DS no le alcanzan los tokens;
  - **PRO-01:** en todos los encargos de la serie queda autorizado quitar de un spec
    `providePrimeNG()` y su import, sin tocar nada más. Cualquier otro cambio a un spec se
    pregunta;
  - **50a · preparación:**
    - `apps/pos-e2e/src/pantallas.spec.ts` abre **cada pantalla del menú** (las 37 de
      `REGISTRO_NAVEGACION_POS`, leídas del registro, así que una pantalla nueva entra sola)
      contra el backend real, y falla ante cualquier respuesta 4xx/5xx de la API o error de
      consola. `API_ESPERADA` lista, con su razón, lo que una pantalla maneja a propósito:
      hoy solo el 404 de `/licencia-local` en Configuración. Verificado con una mutación (una
      URL equivocada en `unidades-medida`);
    - `apps/pos-e2e/src/soporte/humo.ts`: `vigilarErrores`, `abrirPantalla`, `sinErrores`
      y `sinViolacionesSerias` (axe, solo para pantallas ya migradas), para los specs de
      flujo de cada módulo;
    - en la base del e2e, el vendedor del escenario tiene todos los permisos: el admin
      exige 2FA, y los permisos son la única autoridad (SEG-03);
    - `MODULOS_POS_SIN_PRIMENG` en `frontend/eslint.config.mjs`: cada encargo agrega su
      módulo y desde ahí ESLint le prohíbe PrimeNG, specs incluidos. En los componentes se
      conserva la prohibición de `HttpClient`. Verificado agregando `unidades-medida`;
    - **bug encontrado por la red y corregido:** el breadcrumb del shell lanzaba
      `TypeError: Cannot read properties of undefined (reading 'url')` al cargar **cada**
      pantalla. Con `startWith(null)` leía `child.snapshot` antes de que el router lo
      asignara. Ahora se detiene si no hay snapshot, y el breadcrumb se arma en el
      `NavigationEnd` siguiente. La red lo vio fallar en 36 de las 37 pantallas.
  - **50b · piloto (DS, revisado por Claude):**
    - `unidades-medida`, `auditoria` y `nucleo` (inicio) sobre `libs/ui`, sin PrimeNG y en
      `MODULOS_POS_SIN_PRIMENG`. Su e2e de flujo (`apps/pos-e2e/src/modulos/`) pasó antes de
      migrar y pasa después, con axe y sin errores de consola. Unidades se crea desde el
      modal;
    - **autorización para toda la serie (PRO-01):** agregar a un spec existente los providers
      que piden los componentes de `libs/ui`, sin tocar casos. El helper
      `apps/pos/src/app/testing/proveedores-pantalla.ts` usa el registro real
      (`REGISTRO_NAVEGACION_POS`). Además, el responsable autorizó que el caso del diff de
      auditoría lea el overlay de CDK en vez del fixture: `ui-modal` pinta fuera del
      componente. DS había duplicado el diff en un `div hidden` para pasar el test, y se
      quitó;
    - **bug encontrado por la red y corregido:** todo toast lanzaba `HierarchyRequestError`
      desde el 49b. `ToastContentComponent` ponía `aria-live` en su host, dentro del
      contenedor `aria-hidden` de MatSnackBar, que lo tomaba como su región en vivo y
      intentaba meter al padre dentro del hijo. El anuncio queda en MatSnackBar, con su
      `politeness` (`toast-anuncio.spec.ts`, visto en rojo);
    - `accionAuditoria` en `REGISTRO_ESTADOS` (`create`, `update` y `delete`, todos con
      badge), con un test contra el enum de la migración: así el badge sale de `ui-tabla`,
      sin celda propia;
    - en la revisión se corrigieron, con un test visto en rojo cada uno: el filtro de usuario
      vacío (un `computed` sobre un campo común), la página de `meta` que no avanzaba (el
      paginador volvía a 1) y el skeleton en cada recarga, que destruía la barra de filtros
      (UI-18: solo en la primera carga). Las fechas de auditoría quedan como
      `<input type="date">` dentro de `ui-campo`.
  - **50c · configuración y métodos de pago (DS, revisado por Claude):**
    - `configuracion` sobre `libs/ui` y en `MODULOS_POS_SIN_PRIMENG`. Los métodos de pago
      (listado, alta y detalle) también se migran, pero `administracion` entra en la lista
      hasta el 50g, cuando se migren usuarios y roles. E2e de flujo de los dos, verdes antes
      y después, con axe en el tab Empresa, en el listado y en el detalle;
    - **bug encontrado y corregido (axe):** `dynamic-form` ponía el `id` en el host de
      `p-select`, `p-checkbox` y `p-datepicker`, así que el `<label for>` no apuntaba a un
      control y axe marcaba `label` en todo formulario con esos campos. Ahora usa `inputId`
      (test en `ui-shared`, visto en rojo). El e2e de Configuración corría axe en el tab
      Licencia y no lo veía;
    - **pieza nueva en `libs/ui/layout`:** `dl[uiDatos]`, una lista de definiciones con la
      cuadrícula `dt`/`dd`, que pasa a una columna con `PantallaService.angosta()` y sin
      `@media` (UI-04). Sin encapsulación, porque los `dt`/`dd` son contenido proyectado y
      `:host dt` no los alcanza. DS la creó con `:host dt` y un `@media` de 480 px; Claude lo
      corrigió con dos tests vistos en rojo.
      Hay 15 pantallas de detalle con `<dl>` que la usarán en sus etapas;
    - en la revisión se corrigieron, con un test visto en rojo cada uno:
      - el listado mostraba "Editar" y "Desactivar" sin mirar `permisos`;
      - se había perdido el origen global de la fila (ahora es la columna "Origen");
      - la página de `meta` no avanzaba, como en el 50b;
    - **deuda:** el contrato y el backend exigen `minutos_inactividad`, pero el tipo local
      `ConfiguracionSeguridad` lo tiene opcional. Alinearlo obliga a cambiar specs
      existentes (PRO-01), así que `configuracion.service.ts` sigue en
      `contrato-pendientes.json`;
    - **hallazgo:** PrimeNG 22.1.4 verifica una licencia al arrancar y, sin ella, pinta
      "Invalid PrimeUI License" en todas las pantallas (`primeng/config`, solo un
      `console.warn`, que la red del e2e no ve). Pasa desde antes de 50c y refuerza la
      decisión de quitar PrimeNG en la serie 50.
  - **50d · `libs/ui-shared` sin PrimeNG (Claude):**
    - `nucleo-record-tabs`, `nucleo-dynamic-form`, `nucleo-audit-log-viewer` y
      `nucleo-entidad-selector` se reescriben por dentro con la misma API (selectores,
      `@Input`/`@Output`, `form`, `onSubmit()`, `setServerErrors()`, `focus()`, `id =
      field.name`). Las pantallas no cambian. ESLint prohíbe PrimeNG en `ui-shared` (en su
      `eslint.config.mjs`), salvo `data-table/`, que se retira en el 50n;
    - **Material directo, sin `ui-forms`:** `ui-forms` importa `erroresValidacion` de
      `ui-shared`, y usar `ui-select-filtro` o `ui-campo` desde `ui-shared` forma un ciclo
      que Nx rechaza (comprobado). `dynamic-form` usa inputs nativos, `mat-select` sin
      "Todas", `mat-checkbox` y un input nativo con `matDatepicker` (con `matInput`,
      `aria-invalid` queda vacío en un obligatorio vacío). Conserva su markup, sus mensajes y
      los atributos de `ui-campo`: `aria-required`, `aria-invalid` y `aria-describedby`
      hacia el error, con id propio (test visto en rojo);
    - **pestañas con `mat-tab-nav-bar`, no `mat-tab-group`:** PrimeNG pintaba todas las
      pestañas desde el inicio, y de eso dependen 10 tests de `@defer` y varios specs de
      detalle. `mat-tab-group` desmonta las inactivas; con la barra de navegación todas se
      pintan y las inactivas quedan con `hidden`;
    - el selector busca tras 300 ms sin teclear (`mat-autocomplete`); la auditoría es una
      lista propia con `ui-skeleton` en la carga (sale de `cargando-pendientes.json`);
    - **bug encontrado (axe) y corregido:** `nucleo-status-badge` (36 pantallas) tenía texto
      a 2.78:1 (`success`) y 3.06:1 (`info`) con `--nucleo-*`. Pasa a `--nv-*` con los pares
      de `ui-badge` (light: 4.73 a 6.87:1). `status-badge-contraste.spec.ts` mide las 5
      variantes en los dos temas, y `modulos/auditoria-registro.spec.ts` corre axe sobre la
      pestaña de auditoría con entradas; los dos se vieron en rojo;
    - **e2e (PRO-01, tres pasos):** `xss.spec.ts` buscaba la sugerencia con
      `.p-autocomplete-panel`. Primero se agregó un test por rol (`option`), verde con
      PrimeNG; tras la migración se retiró el bloque viejo (`pro-01-autorizado`);
    - **deuda:** sacar `erroresValidacion` de `ui-shared` para romper el ciclo con
      `ui-forms`; después, `dynamic-form` puede usar `ui-select-filtro` (encargo aparte);
    - **hallazgos, sin tocar:** `MetodoPago` no está en `config/auditoria.php`, así que su
      pestaña de auditoría siempre sale vacía; el `matButton` relleno en hover (tema de
      `libs/ui`) baja el contraste de su texto (axe lo marcó a 1280 y a 390 px, solo con el puntero
      encima);
      el input nativo de búsqueda dentro de `ui-campo` no tiene estilo, y a 390 px el
      contenido de las páginas no tiene margen lateral;
    - **CI tras el 50d:** `tema.service.spec.ts` dejaba un `matchMedia` sin `addListener` que
      llegaba a otro archivo (los specs de `pos` comparten `window`) y el `BreakpointObserver`
      de Material fallaba según el orden; `test-setup.ts` lo restaura tras cada test
      (`test-setup.spec.ts`, visto en rojo). `configuracion.spec.ts` falló una vez en CI con
      `color-contrast: 1 nodo(s)` que no se reprodujo en local (ni con la CPU 12 veces más
      lenta, ni con el `matButton` con el puntero encima y con clic); desde entonces
      `sinViolacionesSerias` imprime el selector y el resumen de axe de cada violación.
  - **50e · precios y CRM (Codex):**
    - listados de cupones, reglas de precio y clientes con `ui-tabla`, `ui-filter-bar`,
      paginación y acciones con permisos; crear y detalle con `ui-page-header`, `ui-page` y
      auditoría diferida; `cliente-detalle` con tablas de historial, interacciones y ajuste
      de puntos en `ui-modal`; "Aplica a", segmento y tipo de interacción con
      `ui-select-filtro [todas]="false"` (input nuevo, `c422d3e`). `precios` y `crm` entran en
      `MODULOS_POS_SIN_PRIMENG`;
    - **bugs corregidos (rojo primero):** etiquetas de campaña sin asociar a su control y las
      cinco pestañas del cliente desalineadas de su contenido;
    - **PRO-01 (`pro-01-autorizado`):** los tres casos "Nuevo … navega a la vista dedicada"
      pasan de buscar un `a[href]` a hacer clic en `ui-btn-crear` y comprobar la URL y que no
      se abre un `ui-modal` (`ui-btn-crear` es un `<button [routerLink]>`), con mutación de
      la ruta; el valor del cupón pasa de `10.00%` a `10%` (`PorcentajePipe`). El resto de
      los specs existentes, solo providers;
    - **contrato (deuda, PR de backend aparte):** el OpenAPI de `GET
      /clientes/{cliente}/loyalty` declara `string` para `cliente.id`, `puntos_loyalty` y
      `puntos_acumulados`, que son enteros (el controller arma el arreglo a mano y `Cliente`
      no los castea). El frontend conserva `number` y `loyalty` queda en
      `contrato-pendientes`. El mismo PR corrige `meta.permisos` de `GET /cotizaciones`
      (declarado `unknown[]`, es un objeto de booleanos; aparece en la 50f);
    - **decisión:** sin tabla editable genérica en `ui-tabla`; las líneas editables de
      cotizaciones y devoluciones (50f) son un `FormArray` con `ui-campo`. Se evalúa en la
      Fase 4 con el carrito del TPV;
    - pendientes: contrato 36 → 32, cargando 31 → 28, formato 50 → 47; línea base 3088 →
      2756 líneas. 541 tests de `pos`, 49 e2e, axe en 58 análisis (29 vistas a 1280 y 390 px)
      sin violaciones serias.
  - **50g · usuarios y roles (Claude):**
    - las 8 pantallas de `administracion` (listados, alta, detalle y formularios de usuario
      y rol) sobre `libs/ui`, sin PrimeNG; `administracion` entra en
      `MODULOS_POS_SIN_PRIMENG`. E2e de flujo (`modulos/usuarios.spec.ts`: crea un usuario
      con un rol y lo relee del backend; `modulos/roles.spec.ts`: un rol con permisos de dos
      módulos usando el filtro, y un rol de sistema en solo lectura), con axe;
    - **slot en `dynamic-form` (`ui-shared`, aditivo):** lo que la pantalla proyecta va
      dentro del `<form>`, antes del botón. Un control proyectado inválido bloquea el envío;
      su valor y su `readonly` son de la pantalla (JSDoc de la clase). Antes, Sucursal,
      Roles y Permisos se pintaban debajo del botón;
    - **`ui-checklist-agrupado` (`libs/ui/forms`, aditivo):** genérico, como
      `ControlValueAccessor`; reemplaza al `p-multiselect` agrupado de permisos. Va a
      `libs/ui` porque UI-16 no admite CSS nuevo en `apps/**`. Está en el catálogo
      (`/forms`), así que cambian las capturas de Linux de esa ruta: CI falla una vez en
      "Catálogo visual" y se versionan las del artifact;
    - **bugs encontrados y corregidos, con su test visto en rojo:**
      - la lista de roles (y la de sucursales y permisos) salía vacía: se llenaba en campos
        comunes con OnPush (como en el 50b). La vio el e2e antes de migrar; se corrigió con
        `signal` sobre el código PrimeNG y el e2e pasó en verde antes de la migración;
      - `nucleo-record-tabs` (`ui-shared`) corría el índice de las pestañas cuando una
        empezaba con un `@if`: la consulta de contenido contaba también los `TemplateRef` del
        control de flujo. Ahora solo cuenta los `ng-template` hijos directos
        (`record-tabs-plantillas.spec.ts`);
    - el "solo visualizar" usa `ui-alert`, y la sección de 2FA, `ui-section`. El componente
      de código TOTP es de `auth` y sigue en PrimeNG hasta el 50j;
    - **pregunta abierta para el responsable:** ¿un usuario debe tener al menos un rol? El
      backend acepta roles vacíos y en el 50g no cambia;
    - **hallazgos, sin tocar:** `mat-select` no abre sin opciones, así que si se pulsa Enter
      antes de que lleguen los roles no pasa nada (el e2e espera la respuesta de
      `/roles`); el listado ofrece "Desactivar" también en la fila del propio usuario (ya
      pasaba con PrimeNG; no se comprobó si el backend lo impide).
  - **50f · cotizaciones, apartados y devoluciones (Codex):**
    - listados, formularios y detalles sobre `libs/ui`; los tres módulos entran en
      `MODULOS_POS_SIN_PRIMENG`. E2e de flujo con backend real (`modulos/cotizaciones`,
      `apartados` y `devoluciones`: crear, editar, abono y reembolso mixtos, auditoría
      diferida), verdes antes de migrar;
    - **líneas editables:** un `FormArray` con `ui-campo`, `ui-input-dinero` y
      `ui-input-cantidad` por fila, sin tabla editable genérica (se reevalúa en la Fase 4
      con el carrito del TPV). Sin `precio_manual`, precio y descuento quedan deshabilitados
      y el payload sale de `getRawValue()` (un control deshabilitado no está en
      `form.value`), con test del envío al servicio;
    - `regla-precio-form` usa el slot de `dynamic-form` (50g): "Aplica a" y la categoría
      quedan dentro del `<form>`, antes de Guardar;
    - **bugs corregidos (rojo primero):** el error de `items_devueltos` llegaba indexado
      sobre el payload filtrado y caía en otra fila (ahora se remapea a la fila original);
      el resumen de pagos de `tpv/lineas-pago` quedaba a 3.14:1 (pasa a `--nv-exito-texto`);
    - **PRO-01 (`pro-01-autorizado`):** el caso de precio y descuento de solo lectura en
      `lineas-cotizacion` pasa de `input[type=number][readonly]` a controles deshabilitados,
      sin perder las aserciones de valores y subtotal; los dos casos de `devoluciones-list`
      verifican importe con signo, concepto en texto ("Reembolso"/"Cobro") y el tono de
      peligro de `ui-tabla` en el negativo. Los demás specs existentes, solo providers;
    - **arnés de e2e:** puertos por variable de entorno (`POS_E2E_BACKEND_PORT` y
      `POS_E2E_FRONTEND_PORT`; por defecto 8100 y 4301), para correr sin chocar con otra
      sesión; tiempo por caso de 30 a 60 s (el flujo de roles, con cuatro análisis de axe,
      superaba los 30 s en una máquina cargada), sin reintentos; el reporte HTML de
      Playwright va a `frontend/playwright-report`; los helpers de captura esperan a que el
      toast desaparezca antes de medir con axe (a media animación bajaba a 3.07:1);
    - **deuda:** `meta.permisos` de `GET /cotizaciones` (va en el PR de contrato con
      `loyalty`); `lineas-producto` y `lineas-pago` del TPV siguen en PrimeNG hasta el 50n;
      una variante sin talla ni color se muestra "Agua 1L ()" en la devolución;
    - pendientes: contrato 32 → 30, cargando 26 → 22, formato 47 → 37; línea base 2622 →
      2157 líneas. 574 tests de `pos`, 55 e2e, axe en 50 análisis (25 vistas a 1280 y
      390 px) sin violaciones.
  - **50i · shell, perfil y demo (Claude):**
    - `shell/`, `perfil/` y `demo/` sin PrimeNG; entran en ESLint como
      `CARPETAS_POS_SIN_PRIMENG` (verificado con un import de `primeng` que falla). E2e antes
      de migrar, verdes con PrimeNG (`modulos/perfil.spec.ts` y el primer caso de
      `shell.spec.ts`), y en verde después;
    - **breadcrumb:** `p-breadcrumb` pasa a `ui-migas` (`libs/ui/layout`, aditivo y en el
      catálogo `/layout`): `nav` con nombre accesible, lista ordenada y `aria-current="page"`
      en la última miga. El breadcrumb de pos sigue armando las migas desde
      `data.breadcrumb`;
    - **menú de usuario (nuevo):** `ui-shell` gana el hueco `acciones`, a la derecha del
      encabezado, también en angosta; `libs/ui` no conoce usuario ni tema. El menú vive en
      pos (`shell/menu-usuario`, `mat-menu`): el botón se llama "Menú de usuario: <nombre>";
      el tema va como tres `menuitemradio` con `aria-checked` dentro de un grupo "Tema";
      Preferencias; y **Cerrar sesión**, que antes no existía en la UI. Con éxito,
      `AuthService.logout()` cierra la sesión en las demás pestañas
      (`SesionEntrePestanasService`) y lleva a `/login`; si el backend falla, se limpia la
      sesión local y se va a `/login` igual. Sin confirmación;
    - **tema (UI-03):** el valor por defecto sigue en "claro" mientras queden pantallas con
      PrimeNG; pasa a "sistema" en el 50n, con el retiro de los dos casos de
      `tema.service.spec.ts` que fijan "claro". `TemaService` expone `preferenciaActual`
      (signal) y escucha `matchMedia`: con "sistema", el tema cambia cuando cambia el del
      sistema operativo;
    - **bugs encontrados por axe con el interruptor, con su test visto en rojo:**
      - el `body` de pos tomaba fondo y texto de la paleta fija (`--nucleo-color-surface-50`
        y `-900`): en oscuro el texto suave quedaba sobre fondo claro (1.41:1). Pasa a
        `--nv-fondo` y `--nv-texto`, que en claro valen lo mismo (lo vio `shell.spec.ts`);
      - la capa de estado de Material (12%) bajaba a 4.37:1 el texto primario de un botón
        de texto u outlined con foco o pulsado, en claro; se ve con el menú de usuario
        abierto. `material.scss` fija en 8% la capa de foco y de pulsado y el color del ripple
        del clic, que es otra capa (`material-botones-estado.spec.ts`; el ripple lo vio el e2e
        completo, que a veces corria axe justo tras el clic). Afecta a todos los botones de
        texto y outlined, solo en foco y pulsado;
    - **deuda para el responsable:** UI-03 pide un atributo en `<html>`; el código usa una
      clase de la que dependen tokens y catálogo. Hay que decidir si se corrige el estándar o
      el mecanismo;
    - el sidebar, Preferencias, la lista de dispositivos y el demo pasan de `--nucleo-*`
      (paleta fija, no cambia en oscuro) a semánticos `--nv-*`; los botones, a `matButton`;
      "Cargando dispositivos..." y "Cargando auditoría..." a `ui-skeleton`. Preferencias
      usa `ui-page-header`;
    - **PRO-01:** retirados dos casos de `sidebar-pantalla-angosta.spec.ts` que buscaban
      `p-button` (cubiertos antes por `sidebar-boton-colapsar.spec.ts`, verde con PrimeNG);
      quitados `providePrimeNG()` y el `ConfirmationService` de PrimeNG, ya sin uso, de dos
      specs de `perfil`, y agregado `proveedoresDePantalla()` (solo providers) al de
      Preferencias, para `ui-page-header` (aprobado por el responsable).
  - **50j · auth: login, 2FA y recuperación de contraseña (Claude):**
    - `auth/` sin PrimeNG; entra en `CARPETAS_POS_SIN_PRIMENG` (verificado con un import de
      `primeng` que falla). Solo usaban PrimeNG el campo del código TOTP
      (`two-factor-code-input`, que también usan Preferencias y el detalle de usuario) y la
      configuración inicial de 2FA; login, recuperación y restablecer ya iban sobre
      `dynamic-form`;
    - **e2e de flujo (`auth.spec.ts`), verde antes de migrar y después:** login con
      credenciales erróneas y correctas; login con 2FA (código rechazado y el TOTP real);
      2FA inicial de un admin sin configurar (QR, códigos de recuperación y entrada); y
      recuperación (pide el enlace, restablece y entra con la nueva contraseña). Más axe en
      claro y en oscuro, a 1280 y 390 px, en las cinco pantallas, con sus estados de error.
      `soporte/backend.ts` corre PHP contra la SQLite del e2e para lo que la API no da (el
      secreto TOTP del admin, un token de restablecimiento, un usuario sin 2FA) y calcula el
      TOTP (RFC 6238) en Node;
    - **bugs que vio el e2e antes de migrar, en `master`, con su test visto en rojo:**
      - **login:** tras "Las credenciales no son validas.", corregir la contraseña y volver a
        enviar no hacía nada: el error del servidor quedaba en `correo` hasta editar ese
        campo. `dynamic-form` limpia los errores del servidor al enviar
        (`dynamic-form-envio.spec.ts`); vale para todos sus formularios;
      - **recuperación:** el primer correo con el backend recién levantado tarda unos 6 s
        (compila las vistas del correo) y el botón no daba ninguna señal. `dynamic-form`
        gana `enviando` (botón deshabilitado, `aria-busy` y el indicador pasado el umbral,
        UI-18), que ya pasan login, recuperación y restablecer
        (`auth-formularios-envio.spec.ts`). Al agregarlo apareció otro: `ngOnChanges` rehacía
        el formulario por cualquier input y borraba lo escrito al cambiar `enviando`; ahora
        solo lo rehacen `fields` y `readonly`;
    - **`ui-input-codigo` (nuevo, `libs/ui/forms`, en el catálogo `/forms`):** código de un
      solo uso visible, un solo campo con `inputmode="numeric"`, `autocomplete="one-time-code"`
      y solo dígitos, dentro de `ui-campo` (etiqueta, `aria-invalid` y `aria-describedby`).
      Reemplaza a las seis casillas sin etiqueta de `p-inputotp` en el campo del código y en
      la configuración de 2FA. El rechazo del código es un error del campo (lo anuncia
      `ui-campo`) y se va al escribir; el botón se habilita con 6 dígitos y muestra su
      indicador (`two-factor-code-input-accesibilidad.spec.ts`, visto en rojo con PrimeNG);
    - avisos de error, éxito e inactividad pasan a `ui-alert`; `auth-page.scss` y la
      configuración de 2FA, de `--nucleo-*` (en oscuro la tarjeta seguía blanca con texto
      claro, 1.04:1; el aviso de éxito daba 2.95:1 en claro) a semánticos `--nv-*`;
    - **PRO-01 (con la etiqueta `pro-01-autorizado`):** spec nuevo de comportamiento verde
      con PrimeNG (`two-factor-setup-comportamiento.spec.ts` y
      `two-factor-code-input-comportamiento.spec.ts`), migración, y retirado el caso
      "al confirmar, el boton queda deshabilitado y muestra su indicador pasado el umbral" de
      `two-factor-setup.component.spec.ts`, que buscaba el icono de carga de `p-button`;
    - **pendiente para el responsable:** el backend acepta un código de recuperación en
      lugar del TOTP (`TwoFactorController::verifyLogin`), pero la pantalla solo admite 6
      dígitos: quien perdió su app no tiene cómo usarlo desde la UI. No entra en el 50j.
  - **`ui-btn-enviar` con `deshabilitado` (Claude, `3053091`):** entrada aditiva para
    deshabilitar el botón por una condición del formulario, sin indicador ni `aria-busy`.
    Reemplaza el `fieldset` deshabilitado que la 50f usaba para eso. El caso existente "un
    clic mientras envia no dispara el submit" no comprueba nada (su host usa `(ngSubmit)`
    sin `FormsModule`); no se tocó (PRO-01) y los casos nuevos sí importan `FormsModule`.
  - **50h · saldos (Codex):**
    - cuentas por cobrar, cuentas por pagar, gift cards, notas de crédito y ventas a plazos
      sobre `libs/ui`; los cinco entran en `MODULOS_POS_SIN_PRIMENG`. E2e de flujo
      (`modulos/saldos.spec.ts`: abono, pago, recarga y plan con backend real), con axe;
    - los botones de confirmar abono, pago y recarga y los de crear usan
      `ui-btn-enviar [deshabilitado]`; los seis `fieldset` deshabilitados de la 50f se
      reemplazan igual, con su CSS;
    - **contrato:** `por_antiguedad` de los reportes de cuentas por cobrar y por pagar es
      cadena decimal en el backend y en el OpenAPI (API-02). El tipo local `number` era el
      que estaba mal: pasa a `string` y los cinco servicios salen de `contrato-pendientes`.
      **PRO-01:** en los specs de `reporte-cuentas-cobrar` y `reporte-cuentas-pagar` solo
      cambian los cinco valores del fixture, a cadenas con dos decimales; nombres, casos y
      aserciones iguales. Los demás specs existentes, solo providers;
    - pendientes: contrato 30 → 25, cargando 20 → 15, formato 37 → 27; línea base 2121 →
      1637 líneas. 642 tests de `pos`, 75 e2e, axe en 70 análisis (1280 y 390 px) sin
      violaciones.
  - **Errores de negocio en el interceptor (ARQ-12, UI-13; Claude):**
    - `erroresInterceptor` muestra un toast con el `message` del backend ante un 4xx con
      `error_code` (las `ExcepcionNegocio` y el mapa genérico de `MapaErroresHttp`) en una
      petición que modifica (POST, PUT, PATCH o DELETE). Quedan fuera los GET (la carga
      fallida la muestra la pantalla con el error de `ui-page`), 401 y 419, las validaciones
      422 de Laravel (`errors` sin `error_code`, van a los campos) y lo marcado;
    - usa la misma supresión que el toast técnico (`errorTecnico`): el `toast.error` que la
      pantalla dispara después por el mismo fallo se descarta, así que las 83 llamadas de
      `apps/pos` no cambian en este encargo;
    - **marca nueva `CODIGOS_EN_PANTALLA`** (`HttpContextToken<readonly CodigoError[]>`), en
      lugar de `ERROR_EN_PANTALLA`: calla solo los códigos que la pantalla maneja con su
      propio mensaje, y deja el toast de los demás errores de negocio y de los técnicos (red,
      403, 5xx). `ERROR_EN_PANTALLA` lo calla todo y sigue para auth y el 2FA;
    - **revisión de los 8 archivos con `esErrorNegocio`/`leerErrorNegocio`:** solo
      cotizaciones (crear y actualizar), delivery (crear pedido) y payroll (generar nómina)
      cambian el `message` de `sucursal_requerida` por `MENSAJE_SUCURSAL_REQUERIDA`; sus
      peticiones llevan `CODIGOS_EN_PANTALLA` (en delivery y payroll, congelados, solo esa
      marca). Caja (`caja_ya_cerrada`), ventas (`venta_ya_anulada`) y ventas a plazos
      (`cuota_ya_pagada`, `plan_pago_ya_activo`) muestran el mismo `message` y solo
      reaccionan al código: no se marcan. `auth.interceptor` mira un 401, que queda fuera;
      login y 2FA ya van con `ERROR_EN_PANTALLA`;
    - tests: `errores-interceptor-negocio.spec.ts` (10 casos, 6 vistos en rojo contra
      `master`; los 4 que no muestran toast son guardas) con una mutación por regla, y
      `codigos-en-pantalla-marcas.spec.ts` (3, en rojo sin las marcas). E2e
      `modulos/errores-negocio.spec.ts`: eliminar un rol con usuarios asignados da un solo
      toast con el mensaje del backend. Pasa también en `master`, porque la lista de roles
      ya mostraba ese mismo texto; falla si el interceptor no usa el `message` (mutación).
  - **50k · inventario, catálogos (Codex):**
    - categorías y departamentos (listado, alta, detalle y formulario) sobre `libs/ui`.
      Productos, variantes, compras, proveedores y kardex quedan para la 50m. Los servicios
      conservan la petición paginada y sus firmas, con `RespuestaDe` y `CuerpoDe`; salen de
      `contrato-pendientes`;
    - los formularios propagan `enviando` a `dynamic-form` sin reconstruir sus campos, para
      no perder valores ni errores 422 (mutación de reconstrucción: fallan los cuatro casos);
    - **PRO-01 (`pro-01-autorizado`):** los dos casos "Nueva categoría/departamento navega a
      la vista dedicada" pasan de buscar `a[href]` a hacer clic en `ui-btn-crear` y comprobar
      la URL y que no se abre un `ui-modal`, con mutación de la ruta (como en la 50e);
    - **e2e y hash de contraseñas:** el backend del e2e usa el `HASH_DRIVER` de `.env`
      (Argon2id), y bajo carga el login tardaba más que las esperas de 5 s: de ahí los
      timeouts intermitentes en varias corridas. Con `HASH_DRIVER=bcrypt` y
      `BCRYPT_ROUNDS=4`, como `phpunit.xml`, pasaron los 80. Codex lo aplicó solo como
      variables de su corrida; fijarlo en `playwright.config.ts` va en un PR aparte;
    - pendientes: contrato 23 → 21, cargando 15 → 13; línea base 1637 → 1531 líneas. 671
      tests de `pos`, 80 e2e, axe en 40 análisis sin violaciones.
  - **Detalles de `libs/ui` antes de la revisión visual (otra sesión):**
    - **búsqueda en `ui-campo` (UI-11):** un input nativo proyectado como hijo directo
      toma caja, borde, foco y alto con tokens `--nv-*` (37 px, como `ui-select-filtro`;
      antes 21 px). `ui-campo` pasa a `ViewEncapsulation.None`; sus selectores ya llevaban el
      prefijo `.ui-campo` y los del input van en `:where()`, así que el estilo propio de una
      pantalla sigue ganando y `matInput` y los `ui-*` no cambian. Caso en `/data` del
      catálogo y `buscar-filtro.spec.ts` en claro y oscuro;
    - **margen lateral (UI-04):** venía de `ui-shell`, que no daba relleno al contenido.
      Ahora deja `--nv-spacing-6` y `--nv-spacing-4` en pantalla angosta. Caso nuevo en
      `responsivo.spec.ts`: a 375 px, las 9 rutas del catálogo dejan margen a los dos lados
      sin desbordarse. **Ojo:** 27 pantallas de PrimeNG sin migrar (produccion 6, payroll 4,
      tpv 4, reportes 4, delivery 3, inventario 3, prestamos 3) tienen
      `padding: var(--nucleo-spacing-6)` en su raíz y quedan con margen doble hasta
      migrarse. La 50m, la 50l y la 50n quitan ese relleno; en la revisión visual se mira
      que la venta del TPV, de alto completo, no gane scroll;
    - **ayuda enlazada (UI-04, UI-17):** la ayuda de `ui-campo` tiene id. A un control
      proyectado con id (un `matInput` o un input nativo), `ui-campo` le suma a su
      `aria-describedby` la ayuda y, cuando se muestra, el error, sin quitar ni repetir los
      ids que ya tenía. Los controles de `ui-forms` la enlazan con `descritoPor()`.
      `campo-ayuda.spec.ts`: 4 casos, los 4 en rojo antes del cambio, y 4 mutaciones
      detectadas;
    - **flake de `cotizaciones.spec.ts`: no reproducido.** Con la CPU frenada hasta 20× y
      el permiso retrasado entre 4 y 30 s pasaron las 7 corridas. Precio y descuento están
      deshabilitados hasta que llega el permiso, y Playwright espera a que se habiliten; la
      captura previa espera a que no haya peticiones pendientes. **Resuelto después
      (`fix/input-dinero-enfoque`):** el trace de CI de master (corrida 43338822232) mostró el
      precio de la línea 1 en `$1,820.00`. `ui-input-dinero` pasaba a su texto de edición
      ("18") solo en la siguiente detección de cambios; si caía entre seleccionar todo y
      escribir, el navegador perdía la selección y "20" quedaba pegado al 18. Ahora el foco
      escribe ese texto en el input al momento. `input-dinero-enfoque.spec.ts`: 2 casos vistos
      en rojo (`1820` en lugar de `20`) y con mutación; ningún otro control de `ui-forms`
      reformatea al enfocar;
    - **Escape en `ui-modal` (`fix/modal-escape-overlay`, hallado en la 50l):** el modal
      escuchaba Escape en todo el documento y cerraba sin más; con un `matDatepicker` abierto
      dentro (altas de empleados y nóminas), Escape cerraba el calendario y también el
      formulario. Ahora ignora el Escape que un overlay interno ya atendió
      (`defaultPrevented`). `modal-escape-overlay.spec.ts`: el caso del calendario, visto en
      rojo, y otro que comprueba que sin overlay Escape sigue cerrando. `ui-drawer` escucha
      Escape en su propio panel y el calendario vive fuera de él;
    - ningún test existente cambió. 684 tests de `pos` y 60 de `ui-forms`; la línea base no
      sube. "Catálogo visual" falla una vez por el margen nuevo y se versionan las capturas
      de Linux del artifact. En local, la recuperación de contraseña de `auth.spec.ts` tardó
      más de 20 s con el primer correo y pasó al repetirla: se vigila.
  - **50m · inventario, productos (Codex):**
    - listado, alta, detalle (General, Kardex y Auditoría diferida), formularios de
      producto, variante, compra y proveedor, lista de variantes y kardex sobre `libs/ui`.
      Inventario entra en `MODULOS_POS_SIN_PRIMENG`; los nueve SCSS quedan vacíos y se
      borran, así que el margen lo da `ui-shell`. `producto.service` y `compra.service` usan
      `RespuestaDe` y `CuerpoDe` sin cambiar sus firmas;
    - **stock bajo:** un solo `ui-alert` de peligro por tabla de variante, que nombra en
      texto cada sucursal con `stock_actual ≤ stock_minimo` y sus cantidades, en lugar de
      colorear la fila (no depende solo del color);
    - **bug encontrado por el e2e:** dos respuestas tardías de los catálogos reconstruían el
      formulario de producto y borraban lo escrito. `producto-form` espera categorías y
      departamentos juntos (`forkJoin`) antes de mostrarse, con skeleton y reintento; los dos
      casos se vieron en rojo antes de corregirlo;
    - **PRO-01 (`pro-01-autorizado`):** «Nuevo producto navega…» pasa al clic en
      `ui-btn-crear` con URL exacta y sin `ui-modal` (como en la 50e y la 50k); «muestra un
      mensaje mientras carga» de kardex comprueba el skeleton (UI-18); el caso de stock bajo
      comprueba el `ui-alert` con sucursal y cantidades, y su ausencia; en `xss.spec.ts`
      solo cambia el selector del título, acotado al encabezado del detalle
      (`producto-detalle-encabezado`, h2), porque el h1 es el título compartido
      «Productos». Las cuatro con su mutación en rojo;
    - 19 tests nuevos (`productos-50m.spec.ts`) y el flujo e2e
      `modulos/inventario-productos.spec.ts`: crea producto, variante y proveedor, registra
      una compra y consulta el kardex. 703 tests de `pos`, 82 e2e y 40 análisis axe sin
      violaciones;
    - pendientes: contrato 21 → 19, cargando 13 → 11, formato 27 → 24; línea base 1531 →
      1357 líneas en 96 archivos.
  - **50n-a · tpv y reportes, con cambio mínimo (otra sesión):**
    - las 6 piezas de tpv con PrimeNG (caja, venta, detalle, listado y las líneas de
      producto y de pago) y `reporte-ventas` pasan a `libs/ui`; `ventas-list` cambia
      `nucleo-data-table` por `ui-tabla`. `tpv` y `reportes` entran en
      `MODULOS_POS_SIN_PRIMENG`. Sin cambios de flujo: el TPV se rediseña en la Fase 4 y
      los reportes en la Fase 6;
    - los 4 servicios de tpv usan `RespuestaDe`/`CuerpoDe` con las mismas firmas. El
      contrato tipa como texto el `id` del cupón y la `cantidad` de los items de cotización
      que lee la venta: se convierten con `Number()` (deuda de contrato en el backend);
    - **margen del shell:** a 390 px la venta con líneas desbordaba 12 px; se ajustó el
      relleno de las celdas de la tabla de líneas. El reporte desbordaba 156 px por sus
      tarjetas, con o sin margen; ahora hacen `flex-wrap`. 0 px de scroll horizontal en los
      13 estados a 1280 y 390 px, y axe sin violaciones;
    - **e2e nuevo `modulos/tpv.spec.ts`:** abre caja, cobra una venta de dos líneas con pago
      mixto, revisa el detalle y el listado, cierra caja (la venta queda bloqueada) y filtra
      el reporte de ventas; en verde antes y después de migrar. Usa un vendedor con un rol
      extra con `reportes.ver` (`usuarioConPermisosExtra`), porque el admin exige 2FA, y
      deja la caja abierta al terminar (`asegurarCajaAbierta`);
    - **hallazgo:** `soporte/saldos-50h.ts` crea ventas con `Venta::factory()`, y esa
      factory abre su propia caja en la sucursal aunque ya haya una abierta, saltándose la
      regla de una caja por sucursal. **Resuelto en `fix/venta-factory-caja`:** la factory
      reutiliza la caja abierta de la sucursal y del tenant, y solo abre una si no hay
      (`Factories/VentaFactoryCajaAbiertaTest`, 4 casos, 2 vistos en rojo). Quedan
      anotados: `GastoFactory` deja el gasto en una sucursal y su caja en otra si el test
      pasa `sucursal_id` sin `caja_sesion_id`; y `caja_sesiones` no impide dos cajas
      abiertas por sucursal en la base (la regla vive solo en `CajaService`, sin bloqueo de
      fila), decisión de datos para la Fase 3;
    - ningún caso existente cambió: los specs solo pierden `providePrimeNG`. Caja y los 4
      reportes siguen en `formato-pendientes` porque sus specs buscan importes sin el pipe
      `dinero`. Para la revisión visual: una venta completada ya no lleva insignia (así lo
      define el registro de estados) y los montos de caja quedan fuera de `ui-campo` por los
      ids fijos que busca su spec;
    - pendientes: contrato 19 → 15, cargando 11 → 5, formato 24 → 19; línea base 1357 →
      1293. 703 tests de `pos` y 83 e2e.
  - **50l · producción y congelados (Codex):**
    - producción (insumos, recetas, órdenes y transformaciones) sobre `libs/ui`, y delivery,
      payroll y préstamos con cambio mínimo; los cuatro entran en `MODULOS_POS_SIN_PRIMENG`
      y sus listados dejan `nucleo-data-table` por `ui-tabla`. Ya no queda PrimeNG en
      ninguna pantalla de `pos` (solo `app.config.ts`, que es de la 50n-b);
    - **producción sin detalle:** el backend solo tiene listado y alta (y cambio de estado
      de órdenes), sin `GET /{id}` ni `update`. Las altas pasan a vistas dedicadas
      (`/produccion/<recurso>/nuevo`) y no se inventan rutas `/:id` ni acciones «Ver». El
      detalle queda para el rediseño de producción en la Fase 3, con DAT-01;
    - **congelados:** el alta de empleado y la generación de nómina siguen en modal (no se
      reorganizan). Las fechas usan `matDatepicker` con `PROVEEDORES_FECHA_ES_MX`, que
      `libs/ui/report` ahora exporta, en los `providers` de cada componente; envían con
      `fechaComoIso()` y cargan `YYYY-MM-DD` como día local (tests en
      `America/Mexico_City`, con mutación de carga UTC). Deuda: el adaptador de fechas
      pertenece a `ui/forms`;
    - **hallazgos resueltos aparte:** Escape en `ui-modal` con un calendario abierto
      (`fix/modal-escape-overlay`) y `meta.permisos` sin tipo en el OpenAPI de producción,
      delivery y payroll (`fix/contrato-permisos-produccion`); con ellos, los siete
      `listar()` usan `RespuestaDe`;
    - **PRO-01 (`pro-01-autorizado`), 8 casos:** los cuatro `guardar()` de insumos y órdenes
      preparan la vista de alta en su mismo archivo; «carga las nominas al iniciar» espera
      `$4,000.00`; el caso de crear transformación comprueba la URL de regreso
      (`ultimaCreada` se elimina); dos casos de fechas preparan el día local. Cada uno con
      su mutación en rojo;
    - pendientes: contrato 15 → 7, cargando 5 → 1, formato 19 → 11; línea base 1293 → 1047
      líneas en 90 archivos. 720 tests de `pos`, 87 e2e y 108 análisis axe sin violaciones.
- **Posibles mejoras (roadmap):**
  - **capturas de Linux sin pasar por CI (Docker):** hoy cada PR con cambio visual falla una
    vez en "Catálogo visual", se baja el artifact y se versionan las capturas, porque en el
    equipo de desarrollo no hay Linux. Si el job corre dentro de la imagen oficial de
    Playwright (`mcr.microsoft.com/playwright:v<versión>-noble`) y el equipo tiene Docker
    Desktop, las capturas se generan en local con la misma imagen y van en el mismo commit.
    Cuesta un PR chico y regenerar todas las capturas una vez. El responsable decidió seguir
    con el ciclo actual por ahora (2026-11-05);
  - **forma de los botones:** `ui-btn-enviar` sigue siendo un botón propio rectangular, y los
    de Material (los de `ui-form-actions` y las acciones) tienen forma de píldora. Se unifica
    en el 49e (forms). **Hecho en el 49e;**
  - **skeleton de `ui-tabla` con tope de filas:** en la primera carga, el skeleton dibuja una
    fila por cada fila de la página (25 por defecto). En celular son 25 tarjetas y la
    pantalla mide más de 6000 px antes de que lleguen los datos; viene así desde el 43.
    Propuesta: un tope de 5 filas o tarjetas de skeleton, que basta para dar la forma del
    contenido (UI-18). Anotado por el responsable al revisar el 49g (2026-11-06);
  - **CI rápido para PR de solo documentación:** hoy el workflow no excluye rutas, así que
    un PR que solo toca `docs/**` o un `.md` corre backend, frontend, catálogo visual, e2e
    con backend y concurrencia en MySQL. Propuesta: `paths-ignore` (`docs/**`, `**/*.md`)
    en el workflow principal, más un workflow espejo que, para esas mismas rutas, publica los
    checks requeridos con el mismo nombre y en verde, sin correr nada. Sin el espejo, los
    checks requeridos de `master` quedan pendientes y bloquean el merge. Ojo: un PR que
    mezcle código y docs debe correr todo; `paths-ignore` solo omite el workflow cuando
    *todos* los archivos coinciden. Anotado por el responsable (2026-11-06).
- **Pendientes detectados:**
  - el aviso "Invalid PrimeUI License" aparece en toda la app. **Causa (revisada en el 46):**
    PrimeNG 22 trae un verificador de licencia offline (`@primeui/license-manager`);
    `providePrimeNG` llama a `verifyLicense('primeui', { releaseDate })` y, sin una clave en
    `providePrimeNG({ license })`, responde "No license key configured for PrimeUI" y muestra
    el aviso (`#p-license-host`). **Decisión del responsable:** comprar la licencia PrimeUI
    o fijar una versión de PrimeNG que no la pida. Las capturas del catálogo lo ocultan;
  - ~~a 375 px, `ui-page-header` corta su acción ("Exportar") y `ui-tabla` se desborda~~,
    resuelto en el 48a: el corte venía del desborde de la tabla;
  - `FORMATO_REGIONAL` ya lee la configuración del tenant (45a), pero si `moneda` es un código
    como `USD`, `dinero` da `USD1,250.50`, sin espacio;
  - las libs de feature aún no existen. Los patrones `feature/**` de `stylelint.config.mjs` y
    de `ui-baseline.mjs` apuntan a `frontend/feature/`. Al crear la primera, se ajustan a su
    ruta real;
  - `Produccion` usa `UnidadMedida` (extensión → extensión); las unidades se rediseñan en la
    Fase 3 (DAT-01);
  - permisos de acción distinta que son intencionales: `desactivar` con `.eliminar` y los
    catálogos de apoyo;
  - ~~la suite de `pos` tuvo timeouts bajo carga~~, resuelto en el mantenimiento de los
    timeouts, más arriba;
  - `VentaController` y `CompraController` toman el tenant de `$request->user()` y el resto
    de `TenantContext` (equivalentes); se unifica al migrar a FormRequest (C8);
  - ~~`ui-tabla` no pasa a tarjetas en pantalla angosta (UI-04)~~, hecho en el 48a;
  - el `TemaService` está duplicado en `pos` y en el catálogo. Pasa a una lib cuando `pos`
    tenga interruptor de tema;
  - `openapi-typescript` 7.13.0 declara TypeScript 5 como peer y el repo usa el 6: genera bien,
    pero pnpm avisa.
- **Fase 3 en paralelo (Codex), decidido el 2026-11-05:** mientras DS cierra la Fase 2 en
  `frontend/`, Codex avanza en el backend las reglas de la Fase 3 que no cambian el contrato
  con el frontend. API-02, DAT-08 y la parte de DAT-01/DAT-02 que toca respuestas esperan a
  que termine la migración de pantallas. La Fase 4 no va en paralelo.
  - **ARQ-04, por etapas** (04a guardas; 04b TPV e inventario; 04c apartados, devoluciones y
    gastos; 04d extensiones que mueven saldo; 04e el resto). Convención: la Action abre la
    transacción y bloquea el saldo; el Service recibe el modelo bloqueado y, si escribe un
    saldo, exige `DB::transactionLevel() > 0`. Los 4 módulos congelados quedan exentos.
  - **04a:**
    - `Arquitectura/TransaccionesEnActionsTest` con `PENDIENTES` (16 archivos, 50 usos,
      sin contar comentarios ni textos);
    - grupo `concurrencia` en `backend/tests/Concurrencia`, excluido de la corrida normal y
      que falla con SQLite. Corre en el job "Concurrencia (MySQL)", con `mysql:8.4`. El
      helper lanza procesos hijos reales y espera el `LOCK WAIT` en
      `performance_schema.data_lock_waits`. Como el upsert de stock también bloquea, el
      test exige además `SELECT … FOR UPDATE` dentro de la transacción; así detecta la
      mutación;
    - **corregido en la revisión:** en MySQL, la migración completa fallaba porque
      `insumos` se creaba antes que `unidades_medida` (mismo prefijo `2026_08_10_000001`).
      Codex lo esquivaba en CI migrando primero esas tablas; ahora la de
      `unidades_medida` pasa a `2026_08_09_000001` (DAT-11) y el job migra sin pasos
      especiales, como una instalación nueva. Esa migración ahora declara `strict_types`:
      sale de `sin-strict-types.txt`, y la línea base de PHPStan apunta al nombre nuevo.
      Hay más migraciones con el mismo prefijo, sin dependencias entre sí; el job las
      vigila.
  - **04b, TPV e inventario:**
    - **Actions:** `AbrirCaja` (bloquea la sucursal), `CerrarCaja` (bloquea y relee la
      sesión), `RegistrarVenta` (caja y stocks), `AnularVenta` (caja, venta y stocks),
      `RegistrarMovimiento` (crea la fila de stock si falta y la bloquea) y `RegistrarCompra`.
      Bloquean siempre en el mismo orden, caja → venta → stocks ordenados por variante, para
      no provocar interbloqueos;
    - **núcleos:** cada Service tiene un núcleo que recibe los modelos bloqueados
      (`registrarVentaConBloqueos`, `anularVentaConStocks`, `abrirCajaConSucursal`,
      `cerrarCajaConSesion`, `registrarMovimientoConStock`, `registrarCompraConStocks`) y
      lanza `LogicException` sin transacción abierta. `NucleosRequierenTransaccionTest` no usa
      `RefreshDatabase`, para que esa guarda se pueda probar;
    - **métodos de transición (decidido por el responsable):** las 6 firmas viejas siguen
      como envoltorios `@deprecated`, sin lógica propia, para Apartados, Devoluciones,
      Cotizaciones, Producción, los seeders de escenarios y los tests existentes. Por eso
      `PENDIENTES` sigue en 16 archivos y 50 usos. Se retiran en la 04c y la 04e; en esa
      etapa queda autorizado adaptar solo la llamada de los tests a la firma nueva;
    - ningún test existente cambió; 13 tests nuevos y 5 de concurrencia, cada uno visto
      fallando con su mutación. La línea base de PHPStan baja de 1375 a 1365, y 10
      archivos salen de `sin-strict-types.txt`;
    - el reporte de Codex (`REPORTE_ARQ04b.md`) no se versiona.
  - **04c, apartados, devoluciones y gastos:**
    - **Actions:** `CrearApartado` (stocks), `RegistrarAbonoApartado` (apartado, que se
      vuelve a leer), `LiquidarApartado` (caja, apartado y stocks), `CancelarApartado`
      (apartado y stocks), `RegistrarDevolucion` (caja, venta origen y stocks) y
      `RegistrarGasto` (caja activa). Los controllers de apartados y gastos llaman a las
      Actions;
    - **envoltorios retirados:** `VentaService::anularVenta`, `CajaService::cerrarCaja` y
      las firmas viejas de devolución y gasto. Los 4 de Apartados quedan `@deprecated`
      solo para sus tests, y se retiran en la 04e. `registrarVenta` y
      `registrarMovimiento` quedan para Cotizaciones y Producción;
    - **tests existentes adaptados (autorizado):** solo la llamada y su preparación, a la
      firma nueva del Service, con los modelos bloqueados que prepara
      `tests/Support/Bloqueos04c.php`. Se revisaron `VentaServiceTest` (2),
      `CajaControllerTest` (2), `CerrarCajaTest` (1), `DevolucionServiceTest` (8) y el
      helper de `NotaCreditoServiceTest`: ninguna aserción quitada y el mismo número de
      tests;
    - 13 tests nuevos, 6 de concurrencia (cada uno visto fallando con su mutación) y una
      regresión del canal de eventos del helper (lectura con `LOCK_SH`);
    - `PENDIENTES`: 16 → 14 archivos, 50 → 46 usos. Línea base de PHPStan: 1365 → 1353.
  - **04d, extensiones que mueven saldo:**
    - **16 Actions** en cuentas por cobrar y por pagar (abono, pago, anular, crear desde
      venta o compra), gift cards (emitir, recargar, cargar, cancelar), notas de crédito
      (crear desde devolución, aplicar) y ventas a plazos (crear plan, generar cuotas,
      pagar y marcar cuota). Las firmas viejas de esos Services se retiran;
    - **orden de bloqueo:** caja → cuenta, tarjeta, nota o plan → stocks, en todas.
      `RegistrarVenta` bloquea la gift card y la nota de crédito antes de leer su saldo y
      calcular el pago (antes lo leía sin bloqueo);
    - **L-04 cerrado:** dos abonos simultáneos de 75 sobre un saldo de 100: uno se
      rechaza, el saldo queda en 25 y nunca es negativo. Es uno de 7 casos de concurrencia
      nuevos, cada uno visto fallando con su mutación. CxC, CxP y recargas compiten desde
      sucursales distintas, para que la caja compartida no oculte la carrera;
    - **bug corregido con su test primero:** al pagar la última cuota, un `update([])`
      generaba SQL inválido;
    - **tests existentes adaptados (autorizado):** 33 métodos de `CuentasCobrarServiceTest`,
      `CuentasPagarServiceTest`, `GiftCardServiceTest` y `NotaCreditoServiceTest`, y el
      helper `PreparaNegocio::crearPlan`. Solo cambian la llamada y su preparación, con
      `Bloqueos04d`: ninguna aserción quitada y el mismo número de tests;
    - `PENDIENTES`: 14 → 8 archivos, 46 → 22 usos. Línea base de PHPStan: 1353 → 1345. Los
      temporales de Codex quedan fuera del repo (`C:\Desarrollos\tmp-codex`).
  - **04e, el resto; ARQ-04 queda en Hecho:**
    - **14 Actions** en Cotizaciones (crear, anular y convertir a venta), Producción (entrada
      de insumos, completar orden y transformación), Unidades de medida, y el comando
      `ResetearDosFactorCommand`, que ahora llama a una Action;
    - se retiran los últimos 8 envoltorios (`registrarVenta`, `registrarMovimiento`,
      `registrarCompra`, `abrirCaja` y los 4 de Apartados) y sus 6 helpers de transición.
      Los seeders de escenarios usan Actions;
    - **`PENDIENTES` vacío.** Fuera de `Aplicacion/` solo quedan transacciones en los 4
      módulos congelados (`EXENTOS`);
    - **bug corregido con su test primero:** completar una orden de producción llamaba a
      `InventarioService::ajustarStock()`, que no existe, así que **cualquier** orden
      terminaba en un error fatal. Ahora registra el producto terminado en inventario y
      kardex con el núcleo de movimiento;
    - **cambio de comportamiento, aceptado en la revisión:** al completar una orden, los
      lotes de insumos se bloquean y se valida que alcancen (`StockInsumosInsuficienteException`,
      que antes solo se usaba al crear la orden). Antes, dos órdenes podían consumir el
      mismo último insumo;
    - **PRO-01, a confirmar por el responsable:** en
      `Arquitectura/DependenciasEntreModulosTest`, la regla "solo los controllers importan
      `App\Aplicacion`" ahora acepta también los comandos de consola (`/Console/Commands/`),
      porque el prompt pedía que el comando de 2FA llamara a una Action. Misma aserción y
      mismo número de tests;
    - **tests existentes adaptados (autorizado):** 47 métodos y 15 preparaciones
      compartidas, solo en la llamada y su preparación. Ninguna aserción quitada y el mismo
      número de tests. Se agrega una regresión contra comentarios justo encima de un
      `return`, que en la 04d se colaban en OpenAPI;
    - 6 casos de concurrencia más: 25 en total. Línea base de PHPStan: 1345 → 1317.
  - **ARQ-05, por etapas.** La 05a junta el cálculo en un solo servicio sin cambiar
    resultados. Las listas de precio llegan en la 05c. Impuestos, precio por variante y
    reglas combinables (L-26) esperan decisión del responsable;
  - **05a, un solo `PricingService`:**
    - `PricingService::cotizar(Carrito, ContextoPrecio): CotizacionPrecio`:
      - resuelve las reglas por línea, en cascada variante > producto > categoría > todo,
        y se detiene en el primer nivel con una regla vigente;
      - resuelve el cupón sobre el total;
      - evalúa la vigencia con la fecha del contexto y solo toma filas del tenant del
        contexto o globales;
    - `PrecioService` queda como envoltura `@deprecated`. Tpv, Apartados, Devoluciones,
      Cotizaciones y la validación de cupón pasan por `PricingService`.
      `Arquitectura/PreciosSoloEnPricingTest` impide calcular precios fuera de Precios, sin
      pendientes;
    - **SEG-01, corregido en la revisión:** quitar el filtro de tenant en `vigentes()`
      dejaba pasar los 206 tests de Precios, Tpv, Cotizaciones, Apartados, Devoluciones y
      Arquitectura. La tabla de `PricingServiceTest` suma tres casos, que fallan con esa
      mutación:
      - una regla `todo` de otro tenant no se aplica;
      - con el mismo código en dos tenants, se usa el cupón del tenant del contexto;
      - un cupón que solo existe en otro tenant es inválido;
    - **sucursal del cupón (SEG-02):** `ValidarCuponRequest::toDto()` toma la sucursal del
      usuario, `null` si no tiene. No usa `SucursalOperacion`, porque el payload no trae
      `sucursal_id` (solo `codigo` y `total`). `ContextoPrecio::$sucursalId` es `?int`, nunca
      `0`. `CuponContextoTest`: un usuario sin sucursal, con y sin `sucursales.todas`,
      recibe 200 con la misma respuesta;
    - ningún test existente cambió. Ocho archivos salen de `sin-strict-types.txt`. Línea
      base de PHPStan: 1317 → 1298.
- **Git:** `master` está protegido (ruleset `proteger-master`): todo entra por PR con los tres
  checks en verde.

## 6. Siguiente paso, en orden

1. **Saneamiento de la Fase 1: cerrado el 2026-11-02.** Las 35 filas de la Fase 1 en
   [SEGUIMIENTO_FASES.md](SEGUIMIENTO_FASES.md) están en Hecho. El 2026-11-01 se revisaron
   contra el repo todas las reglas "Desde: Fase 1", y la lista de abajo fue lo que faltaba.
   Hecho: CI con ambas
   suites, C1 (D4), las validaciones de negocio (500 → 422) y las reglas `exists` con
   tenant (API-05), la unicidad con tenant (DAT-09, C4), C11 (D5) y el análisis estático
   bloqueante (Pint, ESLint, PHPStan), C7 (DAT-14), C2 (SEG-03), C3 (SEG-02), C8 (ARQ-02), C5 (API-01), la documentación del repo (`README.md` y
   `.claude/CLAUDE.md`), `composer audit`, las guardas de PRO-01 y DAT-12 con CODEOWNERS
   y `pnpm audit`, la edición parcial de roles y usuarios, C9 y los seeders por escenario (PRO-08). De los conflictos C1-C11
   solo quedan C6 (Fase 3) y C10 (Fase 2).

   **Falta en la Fase 1.** El estado regla por regla está en
   [SEGUIMIENTO_FASES.md](SEGUIMIENTO_FASES.md). En orden, un encargo por línea:
   1. ~~CODEOWNERS de los módulos congelados (ARQ-10), gitleaks en CI (SEG-07) y la guarda de
      URLs fijas en el frontend (ARQ-13)~~, hecho en el encargo 28;
   2. ~~errores 500 sin detalles internos y con `correlation_id` (SEG-11); `storage/` fuera
      del docroot, con sus tests (SEG-08)~~, hecho en el encargo 29;
   3. ~~`migrate:rollback` en CI y snapshot del esquema (DAT-11); `zona_horaria` en la
      configuración del tenant (DAT-06)~~, hecho en el encargo 30;
   3b. ~~2FA: comando `usuarios:resetear-2fa`, códigos de recuperación en los seeders y 30
       días por defecto para admin~~, hecho en el encargo 31. El 2FA sigue siendo obligatorio
       para admin; lo que quita la fricción en tiendas chicas es el PIN de caja (SEG-12,
       Fase 4);
   4. ~~auditar y completar los tests de SEG-10, API-05 y SEG-01~~, hecho en los encargos 32
      y 32b;
   5. ~~guardas de ARQ-08, ARQ-01 y ARQ-06~~, hecho en el encargo 33;
   6. ~~DAT-12: doble codificación en CI y `conciliar:texto`~~, hecho en el encargo 33;
   7. ~~especificación OpenAPI generada y su diff en CI (API-08, parte de la Fase 1)~~, hecho
      en el encargo 34;
   8. ~~regla "los controllers devuelven `JsonResource`", con `PENDIENTES` (API-02, parte de
      la Fase 1)~~, hecho en el encargo 35;
   9. ~~contrato común de listados, con `PENDIENTES` (API-06)~~, hecho en el encargo 36.

   Decisiones del responsable (2026-11-01):
   - de API-02, el dinero y las cantidades como cadena pasan a la Fase 3, con DAT-02;
   - de API-08, los tipos generados en el frontend pasan a la Fase 2;
   - la rama principal sigue siendo `master`: no se renombra a `main`.

   Quedan para fases posteriores:
   - stylelint (PRO-05) pasa a la Fase 2;
   - después de C8: que los Services reciban DTOs en vez de arreglos (se hace al reescribirlos
     en las Fases 3 a 5); `RequiereDosFactorReciente` sigue validando dentro del middleware.
2. **Fase 2: sistema de diseño, cerrada el 2026-11-14.** Sus filas están en
   `SEGUIMIENTO_FASES.md`, todas en Hecho. Lo que pasó a otras fases: ARQ-12b, UI-06b,
   UI-11b y API-08b a la Fase 3, los 4 reportes a la Fase 6 (UI-10). La revisión visual
   y optimización de UX/UI del responsable se hace al terminar la Fase 6 (decisión 8).

   **Cierre (2026-11-13 y 14):**
   - 50n-b: PrimeNG fuera de dependencias, prohibido por ESLint en `apps/pos` y todas las
     libs; `nucleo-data-table` y el preset retirados; tema por defecto "sistema";
   - un usuario tiene al menos un rol; `ConfiguracionSeguridad` con `minutos_inactividad`
     del contrato; caja y reportes con formato por pipe; configuración, detalle de venta,
     Preferencias y visor de auditoría con componentes de `libs/ui`; los servicios de
     administración y perfil con tipos del contrato;
   - contadores: contrato-pendientes 0, cargando-pendientes 0, formato-pendientes 4 (los
     detalles congelados), línea base de CSS 1043 líneas en 90 archivos;
   - deuda anotada: `GastoFactory` (sucursal y caja distintas), `caja_sesiones` sin
     restricción en la base, `abort(403)` sin `error_code`, el adaptador de fechas en
     `ui/report` en vez de `ui/forms`, el detalle de producción `/:id` y acelerar CI.

   **Punto de partida (2026-11-02):**
   - dos libs, `design-tokens` y `ui-shared` (9 componentes), que se reemplazan por las
     `libs/ui/*` de `05_ui_sistema_diseno.md`;
   - ninguna lib ni app tiene etiquetas Nx;
   - 110 componentes y 112 SCSS de pantalla (3970 líneas); ningún color hex, `@media`,
     `innerHTML` ni `HttpClient` en componentes;
   - modo oscuro apagado (`darkModeSelector: false`) y 62 usos del pipe `date` de Angular.

   **Encargos, en orden**, un tema por PR:
   1. ~~capas Nx con etiquetas y `enforce-module-boundaries`, y lint de SEG-04, UI-15 y
      ARQ-12~~, hecho en el encargo 37;
   2. ~~`ui/tokens`: un JSON del que salen las variables CSS, el preset de PrimeNG y los
      breakpoints; tema oscuro; test de contraste (UI-01, UI-03, UI-04)~~, hecho en el
      encargo 38;
   3. ~~stylelint bloqueante y `ui-baseline.json` del CSS por pantalla, que solo baja (PRO-05,
      UI-16)~~, hecho en el encargo 39;
   4. ~~`ui/format`: pipes de dinero, cantidad, fecha, fecha y hora, y porcentaje, más la regla
      de ESLint de plantillas (UI-05) y la de colores literales y clases de color fijo en
      plantillas (UI-01)~~, hecho en el encargo 40;
   5. `ui/feedback`, en tres PRs:
      - ~~41a: registro de estados, badge, toast único, `ui-skeleton` y la regla de lint sin
        "Cargando…" literal (UI-06, UI-13, UI-18), con el QR del 2FA como primer uso~~,
        hecho;
      - ~~41b: 401 en todas las pestañas y reintento ante 419 (SEG-06)~~, hecho;
      - ~~41c: interceptor global de errores sobre el toast (ARQ-12, UI-13)~~, hecho para
        los errores técnicos. Los 4xx de negocio pasan al interceptor con la migración de
        pantallas;
   6. `ui/layout` y `ui/actions`, en tres PRs:
      - ~~42a: `ui-btn-crear`, `ui-btn-exportar` y `ui-row-actions` (UI-07)~~, hecho por DS;
      - ~~42b: registro de navegación, `ui-page-header`, `ui-page` con carga y error,
        `ui-section` y `ui-form-actions` (UI-08, UI-18)~~, hecho;
      - ~~42c: shell responsivo y título del navegador desde el registro (UI-04, UI-08)~~,
        hecho. Los permisos del menú pasan al 45, con API-09;
   7. `ui/data`, en dos PRs:
      - ~~43: `ui-tabla` tipada, `ui-filter-bar` sobre el `meta` de API-06 y `ui-empty`
        (UI-09, UI-05, UI-06, UI-18)~~, hecho;
      - ~~43b: el generador de Nx `ui-listado` (UI-09)~~, hecho;
   8. `ui/forms` y `ui/overlays`, en dos PRs:
      - ~~44a: inputs de dinero, cantidad, contraseña y PIN, `ui-campo` y errores por campo
        (UI-11, componente de SEG-12)~~, hecho;
      - ~~44b: `ui-modal` y `ui-drawer`, `confirm` en tono de peligro, `ui-alert` y
        botones de envío con indicador (UI-13, UI-18)~~, hecho. `allowBindToStyle` se
        retira de las pantallas en la migración;
   9. contrato y sesión, en dos PRs:
      - ~~45a: `GET /sesion` con permisos, módulos y formato regional, y el menú filtrado
        (API-09)~~, hecho;
      - ~~45b: tipos generados con **openapi-typescript** desde `docs/api/openapi.json`, sin
        interfaces escritas a mano (API-08 del frontend)~~, hecho en `libs/api-contrato`
        (no existen libs `domain/*`), con el piloto en `auth` y Gastos. Los demás servicios
        salen de `contrato-pendientes.json` con la migración de pantallas;
   10. ~~catálogo visual `catalogo-ui`, regresión visual con **Playwright** (claro, oscuro y
       375, 768 y 1280 px) y axe (UI-14, UI-03, UI-17)~~, hecho en el encargo 46. Quedan para
       un 46b los e2e con backend: venta en celular, XSS y dos impresiones seguidas (SEG-06);
   11. ~~`ui/report`, solo el componente (UI-10)~~, hecho en el encargo 47;
   12. migración de **las 110 pantallas** a `libs/ui`, en lotes por módulo, que también
       reemplaza los 35 textos "Cargando…" por los estados de carga (UI-18). Los congelados
       van con cambio mínimo. Al terminar se retiran `design-tokens` y `ui-shared` (C10, UI-02
       y UI-16).

   **Regla nueva UI-18 "Estados de carga"** (2026-11-02, a pedido del responsable): skeleton en
   la primera carga, indicador en el botón que envía y error con "Reintentar". Al aprobarla
   había 35 textos "Cargando…", 22 detalles con `@if (cargando())` en texto y ningún skeleton.

   **Decisiones del responsable (2026-11-02):**
   - se migran todas las pantallas dentro de la Fase 2;
   - la regresión visual se hace con Playwright;
   - los tipos se generan con openapi-typescript, sin runtime, y los servicios de `domain/*`
     siguen usando `HttpClient` tipado.

   Los impresos (UI-12) y la accesibilidad del TPV son de la Fase 4.

## 7. Reglas de trabajo con el responsable

- **No hacer `git commit` ni `push` sin indicación explícita.**
- Antes de implementar algo ya aprobado, preguntar: **"¿lo hago yo o preparo el prompt para
  DS?"**. DS es un agente externo que implementa a partir de prompts. Sus prompts y reportes
  van en español.
- Encargos a DS (`docs/estandares/06`, PRO-09):
  - un tema por encargo;
  - solo **agregar** métodos de test, nunca reescribir ni borrar tests existentes;
  - conteo de tests antes y después;
  - checklist de cierre en el reporte;
  - sin commit.
- Revisar siempre el diff de DS contra el prompt: cambios fuera del tema, tests modificados,
  líneas base.
- No correr la suite ni recargar BD de pruebas mientras DS trabaja en el mismo repo.
- **No usar Python** (no está instalado). Usar PHP, Node o las herramientas de edición.
- Archivos en UTF-8 sin BOM. No editar con `Set-Content`/`Out-File` de PowerShell.
- Los documentos de estrategia (plan, tabulador, análisis de mercado, segmentación) no se suben
  al repo.
- Respuestas al responsable en español.

## 8. Archivos de referencia

**En Lite** (`C:\laragon\www\nianva_pos_lite\Docs\`, solo lectura desde aquí):

| Archivo | Para qué |
|---|---|
| `plan_pos_adaptable.md` | Plan maestro por fases (fuente de este documento) |
| `tabulador_de_precios_y_estructura_de_licencias.md` | Planes, precios y payload de licencia con features y límites |
| `roadmap_de_segmentaci_n_de_m_dulos_pos.md` | Segmentación de módulos por plan |
| `segmentacion_plantillas.md` | Plantillas por giro |
| `plan_de_migraci_n_y_arquitectura_pos.md`, `analisis_tecnico_actual.md` | Análisis previos de la migración |
| `estandar_ui.md` | Las 28 reglas visuales de Lite (mapeadas en `docs/estandares/05`) |
| `convenciones.md` | Convenciones de Lite y su checklist §9 (origen de `docs/estandares/06`) |

**En este repo:**
- `docs/estandares/*`: norma superior (aprobada el 2026-10-30);
- `docs/REPORTE_PIN_LITE.md`: cómo funciona el PIN en Lite (login, bypass de admin, bloqueo de
  pantalla, alta y cambio), sus 9 debilidades y la propuesta para adaptarlo (bloqueo del lado del
  servidor, autorización de supervisor SEG-05, un solo componente de PIN);
- `.claude/CLAUDE.md`: resumen accionable de los estándares para quien escribe código;
  si contradice un estándar, gana el estándar;
- `docs/MANUAL_TECNICO.md`, `docs/nucleo_arquitectura.md`, `docs/API_SPECIFICATION.md`,
  `docs/consideraciones_futuras.md`, `docs/01_ARQUITECTURA_BASE.md`,
  `docs/02_CONTRATO_API.md`, `docs/03_ESPECIFICACION_BACKEND.md`,
  `docs/04_ESPECIFICACION_FRONTEND_UX.md` y `docs/ANALYSIS_AND_BLUEPRINT.md`: referencia del
  porqué de lo construido (del 01 al 04 y el blueprint, revisar en el saneamiento si se
  conservan o se archivan). Donde contradigan un estándar aprobado, gana el estándar.

## TREN-G2: retiro de Payroll

Payroll (empleados, nominas y nomina_detalles) se retiro del producto. La migracion de limpieza elimina las tablas y los permisos `payroll.*`; una licencia ya emitida que los traiga sigue validando porque `Planes::deTenant` descarta las features retiradas. Los tests y pantallas del modulo se borraron con la etiqueta PRO-01 autorizada.

## TREN-G3: retiro de Prestamos

Prestamos (prestamos y prestamo_pagos) se retiro del producto. La migracion de limpieza elimina las tablas y los permisos `prestamos.*`; las licencias viejas siguen validando y descartan esa feature. Se elimino el e2e intermitente del modulo.

## TREN-G4: retiro de Delivery

Delivery (pedidos y pedido_items) y el buscador de repartidor se retiraron. La migracion de limpieza elimina las tablas y los permisos `pedidos.*`; las licencias viejas siguen validando y descartan esa feature.

## TREN-G5: retiro de interacciones y campanas de CrmAvanzado

Se retiraron interacciones y campanas de CrmAvanzado. La lealtad, sus rutas/permisos y el reporte CRM de segmentos y lealtad se conservan bajo la feature `crm_avanzado`, que sigue congelada. La migracion de limpieza elimina `crm_interacciones`, `crm_campanas` y los permisos asociados.
