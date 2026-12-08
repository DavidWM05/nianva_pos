<?php

declare(strict_types=1);

namespace App\Modules\Inventario\SoporteImportacion;

final class FormatosCatalogo
{
    /** @return 'csv'|'xlsx' */
    public static function porExtension(string $extension): string
    {
        return strtolower($extension) === 'xlsx' ? 'xlsx' : 'csv';
    }

    public static function abrir(string $extension): FormatoCatalogo
    {
        return self::porExtension($extension) === 'xlsx' ? new XLSX : new CSV;
    }
}
