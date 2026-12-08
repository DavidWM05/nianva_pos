<?php

declare(strict_types=1);

namespace App\Modules\Inventario\SoporteImportacion;

interface FormatoCatalogo
{
    /** @return iterable<int, list<string|null>> */
    public function leer(string $ruta): iterable;

    /** @param iterable<list<string|null>> $filas */
    public function escribir(string $ruta, iterable $filas): void;
}
