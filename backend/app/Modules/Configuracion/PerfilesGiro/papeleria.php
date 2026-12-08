<?php

declare(strict_types=1);

// ARQ-07: perfil de giro como datos. Agregar un giro es agregar un archivo como este.
return [
    'inventario' => ['dias_aviso_caducidad' => 30],
    'tpv' => [
        'perfil_operativo' => 'general',
        'vista_catalogo' => 'cuadricula',
        'densidad' => 'comoda',
    ],
    'clave' => 'papeleria',
    'nombre' => 'Papelería',
    'atributos' => [],
    'unidades' => [
        ['nombre' => 'Pieza', 'abreviatura' => 'pz', 'tipo' => 'entero'],
        ['nombre' => 'Paquete', 'abreviatura' => 'paq', 'tipo' => 'entero'],
    ],
    'categorias' => ['Papelería', 'Escolar', 'Oficina', 'Regalos', 'Servicios'],
    'modulos_sugeridos' => [],
    'avisos' => ['Las copias, impresiones y el enmicado se dan de alta como producto de tipo servicio: no llevan existencia.'],
];
