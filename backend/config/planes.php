<?php

$instalacion = env('POS_CONCESION_INSTALACION');
$concesionesTenant = env('POS_CONCESIONES_TENANT');

return [
    'entorno' => env('POS_ENTORNO_INSTALADO', 'escritorio'),
    'concesiones' => (bool) env('LICENCIAS_PERMITIR_CONCESION_LOCAL', false)
        && is_string($concesionesTenant) && $concesionesTenant !== ''
        ? (json_decode($concesionesTenant, true, flags: JSON_THROW_ON_ERROR) ?? [])
        : [],
    'instalacion' => is_string($instalacion) && $instalacion !== ''
        ? json_decode($instalacion, true, flags: JSON_THROW_ON_ERROR)
        : null,
];
