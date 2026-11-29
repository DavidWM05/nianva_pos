<?php

declare(strict_types=1);

namespace App\Aplicacion\Sucursales;

use App\Aplicacion\Planes\CatalogoSucursales;
use App\Modules\Nucleo\Exceptions\SucursalConCajaAbiertaException;
use App\Modules\Nucleo\Exceptions\SucursalConUsuariosActivosException;
use App\Modules\Nucleo\Exceptions\SucursalUltimaActivaException;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Tpv\Models\CajaSesion;
use Illuminate\Support\Facades\DB;

final class CambiarEstadoSucursal
{
    public function __construct(private readonly CatalogoSucursales $catalogo) {}

    public function ejecutar(Sucursal $sucursal, bool $activo): Sucursal
    {
        if ($activo) {
            $this->catalogo->reactivar($sucursal);

            return $sucursal->refresh();
        }

        return DB::transaction(function () use ($sucursal): Sucursal {
            $actual = Sucursal::sinTenant()
                ->where('tenant_id', $sucursal->tenant_id)
                ->whereKey($sucursal->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            if (! $actual->activo) {
                return $actual;
            }

            $activas = Sucursal::sinTenant()->where('tenant_id', $actual->tenant_id)->where('activo', true)->count();
            if ($activas <= 1) {
                throw new SucursalUltimaActivaException($actual->id);
            }

            if (CajaSesion::sinTenant()->where('sucursal_id', $actual->id)->where('estado', 'abierta')->exists()) {
                throw new SucursalConCajaAbiertaException($actual->id);
            }

            $usuarios = Usuario::sinTenant()->where('sucursal_id', $actual->id)->where('activo', true)->count();
            if ($usuarios > 0) {
                throw new SucursalConUsuariosActivosException($actual->id, $usuarios);
            }

            $actual->update(['activo' => false]);

            return $actual;
        });
    }
}
