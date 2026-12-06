<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Inventario\Dtos\DatosLote;
use App\Modules\Inventario\Dtos\MovimientoInventarioDto;
use App\Modules\Inventario\Support\ReglasCantidad;
use App\Modules\Inventario\Support\ReglasVariante;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Cantidad;
use App\Modules\Nucleo\Support\SucursalOperacion;

final class RegistrarMovimientoRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        $tenantId = $this->tenantId();

        return [
            'variante_id' => ['required', 'integer', ReglasVariante::delTenant($tenantId)],
            'sucursal_id' => ['nullable', 'integer'],
            'tipo' => ['required', 'in:entrada,salida'],
            'cantidad' => ['required', ...ReglasCantidad::paraVariante($tenantId)],
            'motivo' => ['required', 'in:ajuste,merma'],
            'lote_id' => ['nullable', 'ulid'],
            'lote_codigo' => ['nullable', 'string', 'max:60'],
            'fecha_caducidad' => ['nullable', 'date_format:Y-m-d,Y-m'],
        ];
    }

    public function toDto(): MovimientoInventarioDto
    {
        $usuario = $this->user();
        abort_unless($usuario instanceof Usuario, 401);
        $datos = $this->validated();

        return new MovimientoInventarioDto(
            varianteId: (int) $datos['variante_id'],
            sucursalId: SucursalOperacion::paraEscritura($usuario, isset($datos['sucursal_id']) ? (int) $datos['sucursal_id'] : null),
            tipo: $datos['tipo'] === 'entrada' ? 'entrada' : 'salida',
            cantidad: Cantidad::numero($datos['cantidad']),
            motivo: (string) $datos['motivo'],
            usuarioId: $usuario->id,
            lote: DatosLote::desde($datos['lote_codigo'] ?? null, $datos['fecha_caducidad'] ?? null),
            loteUlid: isset($datos['lote_id']) ? (string) $datos['lote_id'] : null,
        );
    }
}
