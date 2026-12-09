<?php

declare(strict_types=1);

namespace App\Modules\Gastos\Http\Requests;

use App\Modules\Gastos\Dtos\GuardarGastoCategoriaDto;
use App\Modules\Gastos\Models\GastoCategoria;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use Illuminate\Validation\Rule;

final class GuardarGastoCategoriaRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        $nombre = Rule::unique('gasto_categorias', 'nombre')->where('tenant_id', $this->tenantId());
        $categoria = $this->route('categoria');
        if ($categoria instanceof GastoCategoria) {
            $nombre->ignore($categoria->id);
        }

        return [
            'nombre' => ['required', 'string', 'max:120', $nombre],
            'activo' => ['required', 'boolean'],
            'orden' => ['required', 'integer', 'min:0', 'max:2147483647'],
        ];
    }

    public function toDto(): GuardarGastoCategoriaDto
    {
        $datos = $this->validated();

        return new GuardarGastoCategoriaDto((string) $datos['nombre'], (bool) $datos['activo'], (int) $datos['orden']);
    }
}
