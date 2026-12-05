# Generadores de Nx (`@nianva/generadores`)

Plugin local de Nx. Se resuelve por el alias `@nianva/generadores` de `tsconfig.base.json` y
no depende de `@nx/devkit`: cada generador escribe con el `tree` que le pasa Nx.

## `ui-listado` (UI-09)

Crea una pantalla de listado con la composición de la regla:
`ui-page-header` → `ui-filter-bar` → `ui-tabla` (con `ui-empty`), dentro de `ui-page` para el
error con "Reintentar".

```
pnpm nx g @nianva/generadores:ui-listado \
  --entidad=nota-credito --plural=notas-credito \
  --modulo=notas-credito --clave=notas-credito \
  --endpoint=/notas-credito --genero=f --tipo=documento
```

| Opción | Qué es |
|---|---|
| `entidad` | Singular en kebab-case. Da la interfaz y el servicio: `NotaCredito`, `NotaCreditoListadoService` |
| `plural` | Plural en kebab-case. Da el componente: `NotasCreditoListadoComponent` |
| `modulo` | Carpeta de `apps/pos/src/app/modules` |
| `clave` | Clave del registro de navegación que usa `ui-page-header` (UI-08) |
| `endpoint` | Ruta del listado en la API, con `/` inicial |
| `dominio` | Biblioteca existente en `libs/domain`. Por defecto coincide con `modulo` |
| `tipo` | `maestro` (por defecto) o `documento`, según los filtros y el orden inicial |
| `genero` | `m` (por defecto) o `f`, para "Nuevo" o "Nueva" en el botón de crear |

Crea, sin sobrescribir nada que ya exista:

- `libs/domain/<dominio>/src/lib/<entidad>.types.ts`: la fila inicial para ajustar al Resource. Maestro usa nombre y activo, documento usa folio y estado;
- `libs/domain/<dominio>/src/lib/<entidad>-listado.service.ts`: `listar()` con filtros tipados y `filtrosAplicados` del backend;
- `modules/<modulo>/pages/<plural>-listado/`: el componente, su plantilla y su spec (carga
  inicial, estado y orden por defecto, búsqueda con `q`, lectura y escritura de la URL y error con "Reintentar").

Ambas variantes muestran el resumen del servidor y conservan los filtros en la URL.
El generador agrega los exports al índice del dominio. La pantalla importa su servicio
desde `@nianva/domain-<dominio>`. Si la biblioteca falta, el generador indica cuál se requiere.
Cada nueva carga cancela la anterior. Maestro inicia con Solo activos y Nombre A–Z.
Documento inicia con Todos y Más recientes, e incluye un rango de fechas en los filtros
secundarios. Ajusta las opciones de estado y orden al contrato del endpoint.

Al terminar imprime lo que falta a mano: la ruta en `app.routes.ts`, la entrada en
`NUCLEO_NAV_GROUPS` y, si es la primera pantalla con `ui-data` o `ui-actions`, `pnpm nx sync`. También recuerda implementar el index con `Listado::aplicar()`,
publicar la meta desde el Resource y agregar un test de filtros sin exentar el endpoint.

Los tests (`ui-listado/index.test.mjs`) corren en CI en el paso "Probar generadores" y pasan
la plantilla generada por las reglas de lint propias.

## Pantalla de reporte (UI-10)

    pnpm nx g @nianva/generadores:ui-reporte --nombre=reporte-demo --modulo=reportes --clave=reportes-demo --endpoint=/ventas/reporte

El generador crea la pantalla tipada y su plantilla paginada. Completa las
columnas y las métricas declaradas, y sigue los pasos impresos para la ruta y
la navegación.
