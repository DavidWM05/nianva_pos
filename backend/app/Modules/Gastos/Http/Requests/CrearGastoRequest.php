<?php

namespace App\Modules\Gastos\Http\Requests;

use App\Modules\Gastos\Dtos\CrearGastoDto;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Support\ReglasTenant;

class CrearGastoRequest extends SolicitudNegocio
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'descripcion' => ['required', 'string', 'max:255'],
            'categoria_id' => ['sometimes', 'required', 'integer', ReglasTenant::existe('gasto_categorias', $this->tenantId())->where('activo', true)],
            'monto' => ['required', 'numeric', 'decimal:0,2', 'min:0.01'],
        ];
    }

    public function toDto(): CrearGastoDto
    {
        $v = $this->validated();

        return new CrearGastoDto(
            descripcion: (string) $v['descripcion'],
            monto: (float) $v['monto'],
            categoriaId: isset($v['categoria_id']) ? (int) $v['categoria_id'] : null,
        );
    }
}
