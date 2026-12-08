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
    'clave' => 'dulceria',
    'nombre' => 'Dulcería',
    'atributos' => [],
    'unidades' => [
        ['nombre' => 'Pieza', 'abreviatura' => 'pz', 'tipo' => 'entero'],
        ['nombre' => 'Kilogramo', 'abreviatura' => 'kg', 'tipo' => 'fraccionario'],
    ],
    'categorias' => ['Dulces', 'Chocolates', 'Botanas', 'Granel', 'Desechables'],
    'modulos_sugeridos' => [],
    'avisos' => [],
];
