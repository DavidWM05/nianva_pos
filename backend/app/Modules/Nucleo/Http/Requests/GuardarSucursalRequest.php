<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Http\Requests;

use App\Modules\Nucleo\Dtos\GuardarSucursalDto;
use App\Modules\Nucleo\Models\Sucursal;
use Illuminate\Validation\Rule;

final class GuardarSucursalRequest extends SolicitudNegocio
{
    /** @return array<string, list<mixed>> */
    public function rules(): array
    {
        $sucursal = $this->route('sucursal');
        $sucursalId = $sucursal instanceof Sucursal ? $sucursal->id : null;
        $crear = $this->isMethod('POST');

        return [
            'nombre' => [
                $crear ? 'required' : 'sometimes',
                'string',
                'max:150',
                Rule::unique('sucursales', 'nombre')
                    ->where('tenant_id', $this->tenantId())
                    ->ignore($sucursalId),
            ],
            'direccion' => ['nullable', 'string', 'max:255'],
            'telefono' => ['nullable', 'string', 'max:20'],
        ];
    }

    public function toDto(): GuardarSucursalDto
    {
        $validados = $this->validated();

        return new GuardarSucursalDto(
            isset($validados['nombre']) ? (string) $validados['nombre'] : null,
            array_key_exists('direccion', $validados) ? ($validados['direccion'] === null ? null : (string) $validados['direccion']) : null,
            array_key_exists('telefono', $validados) ? ($validados['telefono'] === null ? null : (string) $validados['telefono']) : null,
            array_keys($validados),
        );
    }
}
