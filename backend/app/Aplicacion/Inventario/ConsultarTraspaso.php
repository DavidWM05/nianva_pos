<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Models\Kardex;
use App\Modules\Inventario\Models\Traspaso;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\SucursalOperacion;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

final class ConsultarTraspaso
{
    /** @return Builder<Traspaso> */
    public function consulta(Usuario $usuario): Builder
    {
        $sucursal = SucursalOperacion::paraFiltro($usuario, null);

        return Traspaso::query()->where('tenant_id', $usuario->getAttribute('tenant_id'))
            ->when($sucursal !== null, fn (Builder $q) => $q->where(
                fn (Builder $rama) => $rama->where('sucursal_origen_id', $sucursal)->orWhere('sucursal_destino_id', $sucursal),
            ));
    }

    public function ejecutar(Usuario $usuario, string $ulid): Traspaso
    {
        return $this->detallar($this->consulta($usuario)->where('ulid', $ulid)->firstOrFail());
    }

    public function bloquear(Usuario $usuario, string $ulid, ?int $sucursal, bool $recibir): Traspaso
    {
        return Traspaso::query()->where('tenant_id', $usuario->getAttribute('tenant_id'))->where('ulid', $ulid)
            ->when($sucursal !== null, fn (Builder $q) => $q->where(
                $recibir ? 'sucursal_destino_id' : 'sucursal_origen_id', $sucursal,
            ))->lockForUpdate()->firstOrFail();
    }

    public function detallar(Traspaso $traspaso): Traspaso
    {
        $salidas = $this->salidas($traspaso)->load('lote')->groupBy('variante_id');
        foreach ($traspaso->load('lineas')->lineas as $linea) {
            $linea->setRelation('lotesEnviados', $salidas->get($linea->variante_id, collect())->filter(
                fn (Kardex $movimiento) => $movimiento->lote !== null,
            )->values());
        }

        return $traspaso;
    }

    /** @return Collection<int, Kardex> */
    public function salidas(Traspaso $traspaso, bool $bloquear = false): Collection
    {
        $consulta = Kardex::query()->where('referencia_tabla', $traspaso->getTable())
            ->where('referencia_id', $traspaso->getKey())
            ->where('sucursal_id', $traspaso->sucursal_origen_id)
            ->where('tipo', 'salida')->orderBy('id');

        return ($bloquear ? $consulta->lockForUpdate() : $consulta)->get();
    }
}
