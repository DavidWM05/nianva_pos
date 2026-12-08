<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Dtos\DescargaCatalogoDto;
use App\Modules\Inventario\SoporteImportacion\FormatosCatalogo;
use App\Modules\Nucleo\Models\Usuario;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class DescargarCatalogo
{
    public function __construct(private readonly ExportarCatalogo $exportar) {}

    public function ejecutar(Usuario $usuario, DescargaCatalogoDto $dto, bool $plantilla): StreamedResponse
    {
        $formato = FormatosCatalogo::porExtension($dto->formato);
        $atributos = ColumnasCatalogo::atributos((int) $usuario->getAttribute('tenant_id'));
        $columnas = [...ColumnasCatalogo::BASE, ...array_keys($atributos)];
        $filas = $plantilla ? [] : $this->exportar->ejecutar($usuario, $atributos);

        return response()->streamDownload(function () use ($formato, $columnas, $filas): void {
            $archivo = tmpfile();
            if ($archivo === false) {
                throw new RuntimeException('No se pudo preparar la descarga.');
            }

            try {
                $ruta = stream_get_meta_data($archivo)['uri'] ?? null;
                if (! is_string($ruta)) {
                    throw new RuntimeException('No se pudo preparar la descarga.');
                }
                FormatosCatalogo::abrir($formato)->escribir($ruta, (static function () use ($columnas, $filas): iterable {
                    yield $columnas;
                    yield from $filas;
                })());
                rewind($archivo);
                fpassthru($archivo);
            } finally {
                fclose($archivo);
            }
        }, ($plantilla ? 'productos-plantilla.' : 'productos-exportacion.').$formato, [
            'Content-Type' => $formato === 'csv' ? 'text/csv; charset=UTF-8' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        ]);
    }
}
