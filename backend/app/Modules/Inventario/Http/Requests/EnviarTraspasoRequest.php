<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Inventario\Dtos\LineasTraspaso;
use App\Modules\Inventario\Dtos\NuevoTraspaso;
use App\Modules\Inventario\Support\ReglasCantidad;
use App\Modules\Inventario\Support\ReglasVariante;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Cantidad;
use App\Modules\Nucleo\Support\ReglasTenant;
use App\Modules\Nucleo\Support\SucursalOperacion;

final class EnviarTraspasoRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'sucursal_id' => ['nullable', 'integer'],
            'sucursal_destino_id' => ['required', 'integer', ReglasTenant::existe('sucursales', $this->tenantId())],
            'lineas' => ['required', 'array', 'min:1'],
            'lineas.*.variante_id' => ['required', 'integer', 'distinct', ReglasVariante::delTenant($this->tenantId())],
            'lineas.*.cantidad' => ['required', ...ReglasCantidad::paraVariante($this->tenantId(), 'variante_id')],
        ];
    }

    public function toDto(): NuevoTraspaso
    {
        $usuario = $this->user();
        abort_unless($usuario instanceof Usuario, 401);
        $datos = $this->validated();
        $cantidades = [];
        foreach ($datos['lineas'] as $linea) {
            $cantidades[(int) $linea['variante_id']] = Cantidad::numero($linea['cantidad']);
        }

        return new NuevoTraspaso(
            $this->tenantId(),
            $usuario->id,
            SucursalOperacion::paraEscritura($usuario, isset($datos['sucursal_id']) ? (int) $datos['sucursal_id'] : null),
            (int) $datos['sucursal_destino_id'],
            new LineasTraspaso($cantidades),
        );
    }
}
