# Licencia del POS instalado

La activación solicita el código con entrada oculta al ejecutar `php artisan licencia:activar ID_TENANT`. Para automatización existe la opción `--codigo`. La revalidación usa el código cifrado de `licencia_local` y la tarea `licencia:revalidar` del scheduler. El recurso de consulta publica estado, modo operativo, última confirmación y soporte.

El responsable de producto agrega el ID de `nianva-pos` en `config/licencias.php` y publica la llave PEM oficial en `backend/resources/licencias/<kid>.pem` antes de entregar a un cliente. Se distribuyen solo llaves públicas. En una rotación se agrega la nueva llave antes de que el emisor la use. Se conservan las llaves anteriores mientras haya tokens vigentes que las necesiten. Los tests generan sus propias llaves. Las llaves privadas de prueba permanecen en memoria.

Valores vigentes (2026-11-28): el emisor de producción es `https://licencias.nianva.com`; `nianva-pos` es el producto 2 y su llave activa tiene kid `1` (`backend/resources/licencias/1.pem`, RSA 2048). Los planes se identifican por slug: `basico`, `avanzado` y `pro`.

`LICENCIAS_ARCHIVO_INSTANCIA` permite ubicar el UUID fuera de la base de datos. La instalación conserva ese archivo entre reinicios. El respaldo de datos de Fase 8 lo excluye. Un traslado autorizado requiere liberar la instancia en el panel del emisor y volver a activar el POS. El JWT devuelto tras validar firma la instalación y el ID del producto.

`LICENCIAS_PERMITIR_CONCESION_LOCAL` es falso por defecto. Fase 8 mantiene ese valor al instalar para clientes. Desarrollo y Playwright habilitan explícitamente la concesión de instalación. Sin una concesión aplicable, el POS instalado abre una prueba de 15 días con el catálogo Básico. El primer `GET /api/v1/sesion` de un usuario del tenant guarda el inicio UTC en `licencia_local.prueba_desde`. Las evaluaciones de licencia y los intentos de mutación no inician la prueba. La fila de prueba guarda `tipo = null` y la pestaña Licencia muestra la fecha de cierre sin tipo hasta que haya una credencial. Al cumplirse el plazo o si el reloj retrocede por debajo del inicio, el tenant queda en solo lectura con el motivo `prueba_vencida`. La activación recupera la operación conforme a la licencia y conserva el inicio de prueba. Si después se pierde la credencial, se retoma el cómputo original. Con concesión local habilitada, la prueba no aplica.

En `GET /api/v1/sesion`, `licencia.estado` conserva `sin_licencia` durante y después de la prueba. `licencia.prueba_hasta` entrega el corte RFC3339 en UTC con `Z` o `null` con credencial o concesión local. El formulario de activación sigue disponible en solo lectura.

Una licencia firmada `anual` o `demo` pasa a solo lectura con motivo `reloj_atrasado` si el reloj está más de 10 minutos por detrás de la última confirmación. La evaluación conserva los datos de licencia. Corregir la fecha y hora y revalidar con conexión recupera la operación si la licencia sigue vigente. La revalidación exitosa guarda la hora del momento de la confirmación. Las licencias de pago único no están sujetas a esta regla.

## Pantalla de licencia en P2

Con el interruptor `LICENCIAS_PERMITIR_CONCESION_LOCAL` en `true`, el backend acepta `LICENCIAS_PRODUCTO_ID` y `LICENCIAS_LLAVES` para pruebas: el primero fija el entero de producto y el segundo una carpeta con los PEM de prueba. Con el interruptor en `false` ambos se ignoran y rigen el producto y los PEM de `resources/licencias` del código. El ajuste solo existe para permitir el e2e con un emisor falso; no es un bypass de producción.

`GET /api/v1/licencia-local`, `GET /api/v1/sesion` y los controles de PIN siguen accesibles en solo lectura. La revalidación se ejecuta por CLI en S2. P2 agrega `POST /api/v1/licencia-local/activar` con `permiso:licencia.activar`, fuera de `licencia.operativa`, con límite de intentos y auditoría sin el código ni el JWT. El campo de activación es texto en mayúsculas, de 8 a 40 caracteres; no se publica ningún secreto. Desde S3, consultar y elegir terminal forman parte de la sesión en solo lectura. P2 puede abrir la pantalla de licencia aunque aún no se haya elegido terminal.

## PRO-01

El PR de S2 requiere la etiqueta `pro-01-autorizado`.

- `LicenciaClienteServiceTest.php`. Solicitudes con código de activación, fixtures RS256 y expectativas aprobadas de SaaS y gracia. El método `test_servidor_responde_vencida_explicito_se_refleja_de_inmediato` pasó a `test_servidor_responde_vencida_explicito_inicia_la_gracia`.
- `ActivarLicenciaCommandTest.php` y `RevalidarLicenciasCommandTest.php`. Código y tokens firmados en los fixtures de comandos.
- `LicenciaLocalControllerTest.php`. El fixture de gracia usa una licencia anual firmada.
- `LicenciaInstaladaTest.php`. Casos nuevos de contrato, verificación, identidad, gracia, perpetuidad, concesión y solo lectura.
