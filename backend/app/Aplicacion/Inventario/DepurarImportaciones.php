<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Models\ImportacionCatalogo;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

final class DepurarImportaciones
{
    public function ejecutar(): int
    {
        $borradas = 0;
        foreach (ImportacionCatalogo::sinTenant()->where('vence_en', '<=', now())->lazyById() as $importacion) {
            $borradas += DB::transaction(function () use ($importacion): int {
                $vencida = ImportacionCatalogo::sinTenant()->whereKey($importacion->getKey())
                    ->where('vence_en', '<=', now())->lockForUpdate()->first();
                if ($vencida === null) {
                    return 0;
                }
                if (! Storage::disk('local')->delete($vencida->archivo)) {
                    throw new RuntimeException('No se pudo retirar el archivo de importación vencido.');
                }
                $vencida->delete();

                return 1;
            });
        }

        return $borradas;
    }
}
