<?php

declare(strict_types=1);

namespace App\Modules\Auditoria\Services;

use App\Modules\Auditoria\Models\Auditoria;
use Illuminate\Database\Eloquent\Builder;

final class ConsultaAuditoriaGlobal
{
    /** @return Builder<Auditoria> */
    public function consulta(): Builder
    {
        return Auditoria::query()->with('usuario:id,nombre,apellido');
    }

    /** @return array<int, string> */
    public function tablas(): array
    {
        return Auditoria::query()->distinct()->orderBy('tabla_afectada')->pluck('tabla_afectada')->map(fn ($valor): string => (string) $valor)->values()->all();
    }

    /** @return array<int, string> */
    public function acciones(): array
    {
        return Auditoria::query()->distinct()->orderBy('accion')->pluck('accion')->map(fn ($valor): string => (string) $valor)->values()->all();
    }
}
