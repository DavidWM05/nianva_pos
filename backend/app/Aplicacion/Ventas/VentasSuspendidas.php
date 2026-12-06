<?php

declare(strict_types=1);

namespace App\Aplicacion\Ventas;

use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Terminal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Tpv\Dtos\SuspenderVentaDto;
use App\Modules\Tpv\Exceptions\VentasSuspendidasTopeException;
use App\Modules\Tpv\Models\VentaSuspendida;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

/**
 * Ventas suspendidas de la sucursal del usuario (D7): consulta, alta con tope (D8) y descarte.
 * El cobro de una suspendida la borra dentro de RegistrarVenta.
 */
final class VentasSuspendidas
{
    public const TOPE_POR_SUCURSAL = 20;

    private const RELACIONES = ['cliente', 'lineas.variante.producto'];

    /** @return Builder<VentaSuspendida> */
    public function consulta(Usuario $usuario): Builder
    {
        return $this->deLaSucursal($usuario)->with(self::RELACIONES);
    }

    public function buscar(Usuario $usuario, string $ulid): VentaSuspendida
    {
        return $this->consulta($usuario)->where('ulid', strtolower($ulid))->firstOrFail();
    }

    public function suspender(Usuario $usuario, Terminal $terminal, SuspenderVentaDto $dto): VentaSuspendida
    {
        return DB::transaction(function () use ($usuario, $terminal, $dto): VentaSuspendida {
            // El bloqueo de la sucursal serializa las altas para respetar el tope.
            Sucursal::query()->lockForUpdate()->findOrFail($terminal->sucursal_id);
            if ($this->deLaSucursal($usuario)->count() >= self::TOPE_POR_SUCURSAL) {
                throw new VentasSuspendidasTopeException;
            }

            $suspendida = VentaSuspendida::query()->create([
                'tenant_id' => $usuario->getAttribute('tenant_id'),
                'sucursal_id' => $terminal->sucursal_id,
                'terminal_id' => $terminal->id,
                'usuario_id' => $usuario->id,
                'cliente_id' => $dto->clienteId,
                'lista_precio_id' => $dto->listaPrecioId,
                'etiqueta' => $dto->etiqueta,
            ]);
            $suspendida->lineas()->createMany($dto->items);

            return $suspendida->load(self::RELACIONES);
        });
    }

    public function descartar(Usuario $usuario, string $ulid): void
    {
        DB::transaction(function () use ($usuario, $ulid): void {
            $this->deLaSucursal($usuario)->where('ulid', strtolower($ulid))->lockForUpdate()->firstOrFail()->delete();
        });
    }

    public function contarDeTerminal(int $terminalId): int
    {
        return VentaSuspendida::query()->where('terminal_id', $terminalId)->count();
    }

    /** @return Builder<VentaSuspendida> */
    private function deLaSucursal(Usuario $usuario): Builder
    {
        return VentaSuspendida::query()->where('sucursal_id', $usuario->getAttribute('sucursal_id'));
    }
}
