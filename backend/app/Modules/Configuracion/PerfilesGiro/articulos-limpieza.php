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
    'clave' => 'articulos-limpieza',
    'nombre' => 'Artículos de limpieza',
    'atributos' => [],
    'unidades' => [
        ['nombre' => 'Pieza', 'abreviatura' => 'pz', 'tipo' => 'entero'],
        ['nombre' => 'Litro', 'abreviatura' => 'l', 'tipo' => 'fraccionario'],
        ['nombre' => 'Kilogramo', 'abreviatura' => 'kg', 'tipo' => 'fraccionario'],
    ],
    'categorias' => ['Limpieza del hogar', 'A granel', 'Desechables', 'Aromatizantes'],
    'modulos_sugeridos' => [],
    'avisos' => [],
];
