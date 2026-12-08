<?php

declare(strict_types=1);

// ARQ-07: perfil de giro como datos. Agregar un giro es agregar un archivo como este.
// D24: vende por peso con etiquetas de báscula (D20).
return [
    'inventario' => ['dias_aviso_caducidad' => 3, 'peso_variable_activo' => true],
    'tpv' => [
        'perfil_operativo' => 'rapida',
        'vista_catalogo' => 'express',
        'densidad' => 'compacta',
    ],
    'clave' => 'carniceria',
    'nombre' => 'Carnicería',
    'atributos' => [],
    'unidades' => [
        ['nombre' => 'Kilogramo', 'abreviatura' => 'kg', 'tipo' => 'fraccionario'],
        ['nombre' => 'Pieza', 'abreviatura' => 'pz', 'tipo' => 'entero'],
    ],
    'categorias' => ['Res', 'Cerdo', 'Pollo', 'Embutidos', 'Otros'],
    'modulos_sugeridos' => [],
    'avisos' => [],
];
