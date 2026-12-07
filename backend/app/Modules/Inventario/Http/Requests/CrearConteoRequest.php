<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Inventario\Dtos\NuevoConteo;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\ReglasTenant;
use App\Modules\Nucleo\Support\SucursalOperacion;

final class CrearConteoRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'alcance' => ['required', 'in:total,categoria,departamento,productos'],
            'ciego' => ['sometimes', 'boolean'],
            'sucursal_id' => ['nullable', 'integer'],
            'categoria_id' => ['required_if:alcance,categoria', 'prohibited_unless:alcance,categoria', 'integer', ReglasTenant::existe('categorias', $this->tenantId())],
            'departamento_id' => ['required_if:alcance,departamento', 'prohibited_unless:alcance,departamento', 'integer', ReglasTenant::existe('departamentos', $this->tenantId())],
            'producto_ids' => ['required_if:alcance,productos', 'prohibited_unless:alcance,productos', 'array', 'min:1'],
            'producto_ids.*' => ['integer', 'distinct', ReglasTenant::existe('productos', $this->tenantId())],
        ];
    }

    public function toDto(): NuevoConteo
    {
        $usuario = $this->user();
        abort_unless($usuario instanceof Usuario, 401);
        $datos = $this->validated();
        $seleccion = match ($datos['alcance']) {
            'categoria' => [(int) $datos['categoria_id']],
            'departamento' => [(int) $datos['departamento_id']],
            'productos' => array_values(array_map('intval', $datos['producto_ids'])),
            default => [],
        };

        return new NuevoConteo(
            $this->tenantId(),
            SucursalOperacion::paraEscritura($usuario, isset($datos['sucursal_id']) ? (int) $datos['sucursal_id'] : null),
            $usuario->id,
            (string) $datos['alcance'],
            $seleccion,
            $this->boolean('ciego', true),
        );
    }
}
