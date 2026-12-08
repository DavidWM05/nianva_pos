<?php

declare(strict_types=1);

namespace App\Modules\Inventario\SoporteImportacion;

use RuntimeException;

final class CSV implements FormatoCatalogo
{
    public function leer(string $ruta): iterable
    {
        $archivo = fopen($ruta, 'rb');
        if ($archivo === false) {
            throw new RuntimeException('No se pudo abrir el catálogo.');
        }

        try {
            $muestra = fgets($archivo);
            if ($muestra === false) {
                return;
            }
            rewind($archivo);
            if (str_starts_with($muestra, "\xEF\xBB\xBF")) {
                fseek($archivo, 3);
            }
            $separador = substr_count($muestra, ';') > substr_count($muestra, ',') ? ';' : ',';

            while (($fila = fgetcsv($archivo, separator: $separador, escape: '')) !== false) {
                yield array_map(static fn (?string $valor): ?string => $valor === null || mb_check_encoding($valor, 'UTF-8')
                    ? $valor
                    : mb_convert_encoding($valor, 'UTF-8', 'Windows-1252'), $fila);
            }
        } finally {
            fclose($archivo);
        }
    }

    public function escribir(string $ruta, iterable $filas): void
    {
        $archivo = fopen($ruta, 'wb');
        if ($archivo === false) {
            throw new RuntimeException('No se pudo escribir el catálogo.');
        }

        try {
            fwrite($archivo, "\xEF\xBB\xBF");
            foreach ($filas as $fila) {
                fputcsv($archivo, $fila, escape: '');
            }
        } finally {
            fclose($archivo);
        }
    }
}
