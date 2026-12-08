<?php

declare(strict_types=1);

namespace App\Modules\Inventario\SoporteImportacion;

use DateInterval;
use DateTimeInterface;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Reader\XLSX\Options;
use OpenSpout\Reader\XLSX\Reader;
use OpenSpout\Writer\XLSX\Writer;

final class XLSX implements FormatoCatalogo
{
    public function leer(string $ruta): iterable
    {
        $opciones = new Options;
        $opciones->SHOULD_PRESERVE_EMPTY_ROWS = true;
        $lector = new Reader($opciones);
        $lector->open($ruta);

        try {
            foreach ($lector->getSheetIterator() as $hoja) {
                foreach ($hoja->getRowIterator() as $fila) {
                    yield array_map(static fn ($valor): ?string => match (true) {
                        $valor instanceof DateTimeInterface => $valor->format('Y-m-d'),
                        $valor instanceof DateInterval => $valor->format('%H:%I:%S'),
                        is_bool($valor) => $valor ? '1' : '0',
                        $valor === null => null,
                        default => (string) $valor,
                    }, $fila->toArray());
                }

                return;
            }
        } finally {
            $lector->close();
        }
    }

    public function escribir(string $ruta, iterable $filas): void
    {
        $escritor = new Writer;
        $escritor->openToFile($ruta);

        try {
            foreach ($filas as $fila) {
                $escritor->addRow(Row::fromValues($fila));
            }
        } finally {
            $escritor->close();
        }
    }
}
