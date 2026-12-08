<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Inventario\Dtos\DatosLote;
use App\Modules\Inventario\Dtos\MovimientoInventarioDto;
use App\Modules\Inventario\Models\MotivoAjuste;
use App\Modules\Inventario\Support\ReglasCantidad;
use App\Modules\Inventario\Support\ReglasVariante;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Cantidad;
use App\Modules\Nucleo\Support\ReglasTenant;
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
            // D28: el motivo sale del catálogo y de él se deriva ajuste o merma. `motivo` suelto
            // sigue aceptándose por compatibilidad con los clientes que aún lo mandan, sin foto en el
            // kardex; los dos a la vez se rechazan.
            'motivo_ajuste_id' => ['required_without:motivo', 'prohibits:motivo', 'integer', ReglasTenant::existe('motivos_ajuste', $tenantId)->where('activo', true)],
            'motivo' => ['required_without:motivo_ajuste_id', 'in:ajuste,merma'],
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
        $motivo = isset($datos['motivo_ajuste_id']) ? MotivoAjuste::query()->findOrFail((int) $datos['motivo_ajuste_id']) : null;

        return new MovimientoInventarioDto(
            varianteId: (int) $datos['variante_id'],
            sucursalId: SucursalOperacion::paraEscritura($usuario, isset($datos['sucursal_id']) ? (int) $datos['sucursal_id'] : null),
            tipo: $datos['tipo'] === 'entrada' ? 'entrada' : 'salida',
            cantidad: Cantidad::numero($datos['cantidad']),
            motivo: $motivo === null ? (string) $datos['motivo'] : $motivo->tipo,
            usuarioId: $usuario->id,
            lote: DatosLote::desde($datos['lote_codigo'] ?? null, $datos['fecha_caducidad'] ?? null),
            loteUlid: isset($datos['lote_id']) ? (string) $datos['lote_id'] : null,
            motivoDetalle: $motivo?->nombre,
        );
    }
}
