<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Inventario\Dtos\MotivoAjusteDto;
use App\Modules\Inventario\Models\MotivoAjuste;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use Illuminate\Validation\Rule;

final class GuardarMotivoAjusteRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        // DAT-09: el nombre es único por tenant; en edición se ignora el propio motivo.
        $motivo = $this->route('motivoAjuste');
        $motivoId = $motivo instanceof MotivoAjuste ? $motivo->id : null;

        return [
            'nombre' => [
                'required', 'string', 'max:80',
                Rule::unique('motivos_ajuste', 'nombre')->where('tenant_id', $this->tenantId())->ignore($motivoId),
            ],
            'tipo' => ['required', 'in:ajuste,merma'],
            // Reactivar un motivo inactivo es editarlo con activo=true, como en los demás maestros.
            'activo' => ['sometimes', 'boolean'],
        ];
    }

    /** @return array<string, string> */
    public function messages(): array
    {
        return ['nombre.unique' => 'Ya existe un motivo con ese nombre.'];
    }

    public function toDto(): MotivoAjusteDto
    {
        $v = $this->validated();

        return new MotivoAjusteDto(
            nombre: (string) $v['nombre'],
            tipo: $v['tipo'] === 'merma' ? 'merma' : 'ajuste',
            activo: $this->has('activo') ? $this->boolean('activo') : null,
        );
    }
}
