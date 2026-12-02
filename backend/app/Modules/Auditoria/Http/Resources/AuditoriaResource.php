<?php

declare(strict_types=1);

namespace App\Modules\Auditoria\Http\Resources;

use App\Modules\Auditoria\Models\Auditoria;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

/** @mixin Auditoria */
class AuditoriaResource extends JsonResource
{
    /**
     * @return array{
     *     id: int,
     *     tabla_afectada: string,
     *     registro_id: int,
     *     accion: string,
     *     usuario_id: int|null,
     *     usuario_nombre: string|null,
     *     cambios: array<string, array{antes: mixed, despues: mixed}>|null,
     *     fecha: Carbon
     * }
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tabla_afectada' => $this->tabla_afectada,
            'registro_id' => $this->registro_id,
            /** @var 'create'|'update'|'delete' */
            'accion' => $this->accion,
            'usuario_id' => $this->usuario_id,
            'usuario_nombre' => $this->usuario?->nombre,
            /** @var array<string, array{antes: mixed, despues: mixed}>|null */
            'cambios' => $this->cambios,
            'fecha' => $this->created_at,
        ];
    }
}
