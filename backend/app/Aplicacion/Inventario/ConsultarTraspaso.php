<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Models\Kardex;
use App\Modules\Inventario\Models\Traspaso;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\SucursalOperacion;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\SoftDeletingScope;

final class ConsultarTraspaso
{
    /** C4: los nombres que pintan el listado, el registro y la remisión. */
    private const NOMBRES = ['sucursalOrigen', 'sucursalDestino', 'enviadoPor', 'recibidoPor', 'canceladoPor'];

    /** @return Builder<Traspaso> */
    public function consulta(Usuario $usuario): Builder
    {
        $sucursal = SucursalOperacion::paraFiltro($usuario, null);

        return Traspaso::query()->with(self::NOMBRES)->where('tenant_id', $usuario->getAttribute('tenant_id'))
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
        $traspaso->loadMissing(self::NOMBRES);
        // Un producto dado de baja después del envío conserva su nombre en el documento.
        foreach ($traspaso->load([
            'lineas.variante.producto' => fn ($producto) => $producto->withoutGlobalScope(SoftDeletingScope::class),
            'lineas.variante.valoresAtributo.valor.atributo',
        ])->lineas as $linea) {
            $linea->setRelation('lotesEnviados', $salidas->get($linea->variante_id, collect())->filter(
                fn (Kardex $movimiento) => $movimiento->lote !== null,
            )->values());
        }

        return $traspaso;
    }

    /**
     * C4: las sucursales activas del negocio, para elegir el destino de un envío y para los
     * filtros del listado. El origen se descarta en la pantalla, que lo conoce.
     *
     * @return Collection<int, Sucursal>
     */
    public function sucursales(Usuario $usuario): Collection
    {
        return Sucursal::query()->where('tenant_id', $usuario->getAttribute('tenant_id'))->where('activo', true)
            ->orderBy('nombre')->orderBy('id')->get(['id', 'nombre']);
    }

    /** C4: los traspasos que van en camino a la sucursal, para la tarjeta del Inicio. */
    public function contarPorRecibir(int $tenantId, int $sucursalId): int
    {
        return Traspaso::query()->where('tenant_id', $tenantId)->where('sucursal_destino_id', $sucursalId)
            ->where('estado', 'en_transito')->count();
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
