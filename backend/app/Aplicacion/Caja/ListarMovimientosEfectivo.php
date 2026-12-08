<?php

declare(strict_types=1);

namespace App\Aplicacion\Caja;

use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Tpv\Dtos\ConsultarCajaDeMovimientoDto;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Models\MovimientoEfectivo;
use Illuminate\Database\Eloquent\Collection;

final class ListarMovimientosEfectivo
{
    /** @return Collection<int, MovimientoEfectivo> */
    public function ejecutar(ConsultarCajaDeMovimientoDto $dto, Usuario $usuario): Collection
    {
        $sucursal = (int) $usuario->getAttribute('sucursal_id');
        $caja = CajaSesion::query()->where('ulid', $dto->cajaUlid)
            ->where('sucursal_id', $sucursal)->firstOrFail();

        return MovimientoEfectivo::query()->where('caja_sesion_id', $caja->id)->orderByDesc('id')->get();
    }
}
