<?php

// El emisor de licencias vive en otro repositorio. Este cliente usa el slug fijo nianva-pos.
$concesionLocal = (bool) env('LICENCIAS_PERMITIR_CONCESION_LOCAL', false);
// ID de nianva-pos en el emisor de producción (https://licencias.nianva.com); su llave es resources/licencias/1.pem.
$productoOficial = 2;
$productoPrueba = env('LICENCIAS_PRODUCTO_ID');
$llavesPrueba = env('LICENCIAS_LLAVES');
$llavesOficiales = collect(glob(resource_path('licencias/*.pem')) ?: [])
    ->mapWithKeys(fn (string $ruta): array => [pathinfo($ruta, PATHINFO_FILENAME) => $ruta])
    ->all();

return [
    // URL base del emisor que valida los códigos del POS.
    'servidor_url' => env('LICENCIAS_SERVIDOR_URL'),
    // Tiempo máximo de espera por solicitud al emisor.
    'timeout_segundos' => (int) env('LICENCIAS_TIMEOUT_SEGUNDOS', 10),
    // Cron del comando programado en routes/console.php. Por defecto, a las 03:00 diariamente.
    'revalidacion_cron' => env('LICENCIAS_REVALIDACION_CRON', '0 3 * * *'),
    // Habilita la concesión local para desarrollo y e2e cuando falta una licencia.
    'permitir_concesion_local' => $concesionLocal,
    'dias_prueba' => 15,
    'tolerancia_reloj_minutos' => 10,
    // Archivo privado con el UUID persistente de esta instalación.
    'archivo_instancia' => env('LICENCIAS_ARCHIVO_INSTANCIA', storage_path('app/private/identidad-licencia')),
    // El responsable fija aquí el ID oficial de nianva-pos al darlo de alta en producción.
    // Va en código para que el entorno no pueda cambiar qué producto acepta el verificador.
    'producto_id' => $concesionLocal && is_numeric($productoPrueba)
        ? (int) $productoPrueba
        : $productoOficial,
    // PEM públicos versionados por kid para verificar y rotar la firma.
    // Se distribuyen con el código para que el entorno no pueda sustituir la raíz de confianza.
    // Solo la concesión local de desarrollo/e2e puede sustituirlos por una ruta de pruebas.
    'llaves' => $concesionLocal && is_string($llavesPrueba) && $llavesPrueba !== ''
        ? collect(glob(rtrim($llavesPrueba, '/\\').DIRECTORY_SEPARATOR.'*.pem') ?: [])
            ->mapWithKeys(fn (string $ruta): array => [pathinfo($ruta, PATHINFO_FILENAME) => $ruta])
            ->all()
        : $llavesOficiales,
];
