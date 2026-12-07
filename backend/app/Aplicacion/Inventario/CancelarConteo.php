<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Models\ConteoInventario;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\SucursalOperacion;
use Illuminate\Support\Facades\DB;

final class CancelarConteo
{
    public function __construct(private readonly ConsultarConteo $conteos) {}

    public function ejecutar(Usuario $usuario, string $ulid): ConteoInventario
    {
        $sucursal = SucursalOperacion::paraFiltro($usuario, null);

        return DB::transaction(function () use ($usuario, $ulid, $sucursal): ConteoInventario {
            $conteo = $this->conteos->bloquearBorrador($usuario, $ulid, $sucursal);
            $conteo->update(['estado' => 'cancelado']);

            return $conteo->load('lineas');
        });
    }
}
