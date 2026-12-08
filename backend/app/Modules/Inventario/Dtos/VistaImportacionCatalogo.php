<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Dtos;

final readonly class VistaImportacionCatalogo
{
    /**
     * @param  list<FilaImportacionCatalogo>  $filas
     * @param  array{crear: int, actualizar: int, omitir: int, variantes: array{crear: int, actualizar: int, omitir: int}, categorias: list<string>, departamentos: list<string>, avisos: list<array{fila: int, columna: string, mensaje: string}>}  $resumen
     * @param  list<array{fila: int, columna: string, mensaje: string}>  $errores
     */
    public function __construct(public array $filas, public array $resumen, public array $errores) {}
}
