<?php

declare(strict_types=1);

// ARQ-07: perfil de giro como datos. Agregar un giro es agregar un archivo como este.
// D24: vende por peso con etiquetas de báscula (D20).
return [
    'inventario' => ['dias_aviso_caducidad' => 7, 'peso_variable_activo' => true],
    'tpv' => [
        'perfil_operativo' => 'general',
        'vista_catalogo' => 'cuadricula',
        'densidad' => 'comoda',
    ],
    'clave' => 'cremeria',
    'nombre' => 'Cremería',
    'atributos' => [],
    'unidades' => [
        ['nombre' => 'Kilogramo', 'abreviatura' => 'kg', 'tipo' => 'fraccionario'],
        ['nombre' => 'Pieza', 'abreviatura' => 'pz', 'tipo' => 'entero'],
        ['nombre' => 'Litro', 'abreviatura' => 'l', 'tipo' => 'fraccionario'],
    ],
    'categorias' => ['Quesos', 'Cremas y lácteos', 'Embutidos', 'Abarrotes'],
    'modulos_sugeridos' => [],
    'avisos' => [],
];
