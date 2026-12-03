# CI local en Docker

Ejecuta los pasos de `.github/workflows/ci.yml` contra el árbol actual, incluidos los archivos nuevos que Git no ignora. Puedes correrlo antes del commit. Usa Docker Desktop con WSL2 y contenedores Linux, Node 22.20.0 en el host, Git, tar y acceso a los registros de imágenes y dependencias. Reserva al menos 8 GB de memoria para Docker y 20 GB de disco libre.

Ejecuta el lanzador desde la raíz del repositorio.

```sh
node tools/ci-local/ci-local.mjs
node tools/ci-local/ci-local.mjs --solo backend,escaneo --base origin/master
node tools/ci-local/ci-local.mjs --solo frontend --solo e2e
node tools/ci-local/ci-local.mjs --actualizar-capturas
node tools/ci-local/ci-local.mjs --completo --base origin/master
```

`--actualizar-capturas` selecciona Catálogo y usa los comandos de `catalogo-snapshots.yml`. Las capturas salen en `tools/ci-local/salida/<corrida>/catalogo/linux/`. Para cotejar un artefacto descargado de Actions, usa `cmp` sobre los archivos correspondientes y comprueba también que ambos directorios tengan los mismos nombres.

Cada job recibe una copia de trabajo independiente del mismo archivo preparado al arrancar. El bind mount del repositorio es de solo lectura y las instalaciones quedan dentro del contenedor. Composer y pnpm comparten cachés en volúmenes con nombre entre corridas. La base de MySQL pertenece al proyecto Compose de cada corrida y no publica puertos al host.

Los pasos de instalación de Actions se resuelven con las imágenes y el snapshot de Git. Las guardas de comparación usan la referencia local indicada en `--base`. Actualízala en Git antes de correr si necesitas incorporar cambios remotos. La autorización por etiqueta PRO-01 corresponde al PR y la guarda local siempre se ejecuta. En el E2E local, Chromium ya está incluido en la imagen de Playwright. En GitHub, el E2E con backend conserva su job PHP y la instalación de Chromium existentes.

El resumen indica estado, segundos y nombre de log por paso. Los logs y artefactos quedan en `tools/ci-local/salida/<fecha>/`. Cualquier fallo produce un código de salida distinto de cero. La primera corrida incluye descarga y construcción de imágenes. La segunda evita esas descargas y reutiliza las cachés de paquetes. Dos regeneraciones de catálogo en Docker Desktop tomaron entre 10 y 13 minutos con distinta carga de trabajo. Consulta el resumen para medir los demás jobs en tu equipo.

El ejecutor lee los comandos de ambos workflows y rechaza cambios sin revisar. Cuando cambies un workflow, revisa la traducción de acciones, condiciones y entorno, actualiza sus SHA-256 en `paridad.json` con finales LF y corre los tests de `tools/ci-local`. El test de paridad falla si se añade, elimina o modifica un paso sin actualizar esa revisión.

Un diff exclusivamente documental contra `--base` ejecuta solo Escaneo. La clasificación incluye los archivos nuevos no ignorados y usa la misma regla que el job `cambios` de GitHub en `solo-docs.txt`. Un diff vacío o un error de clasificación mantienen la selección de jobs. `--completo` fuerza los seis jobs y se usa por separado de `--solo` y `--actualizar-capturas`. La regeneración explícita de capturas sigue ejecutando Catálogo.
