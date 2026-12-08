<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Database\Eloquent\Builder;

final class ListarLotes
{
    /**
     * @return array{Builder<InventarioLote>, array<string, mixed>}
     */
    public function ejecutar(Usuario $usuario, ?int $sucursal, bool $incluirAgotados): array
    {
        $consulta = InventarioLote::query()->with('variante.producto')
            ->where('tenant_id', $usuario->getAttribute('tenant_id'))
            ->whereHas('variante.producto', fn (Builder $q) => $q->where('tipo', 'inventariable'))
            ->when($sucursal !== null, fn (Builder $q) => $q->where('sucursal_id', $sucursal))
            ->unless($incluirAgotados, fn (Builder $q) => $q->where('cantidad', '>', 0));

        $configuracion = ConfiguracionTenant::actual();
        $hoy = today($configuracion?->zona_horaria)->toDateString();
        $dias = $configuracion->dias_aviso_caducidad ?? 30;
        $limite = $this->limitePara($consulta);
        $consulta->select('inventario_lotes.*')->selectRaw(
            "case when fecha_caducidad < ? then 'caducado' when fecha_caducidad <= {$limite} then 'por_caducar' else 'vigente' end as estado_caducidad",
            [$hoy, $hoy, $dias],
        );

        return [$consulta, [
            'campos_ordenables' => ['fecha_caducidad', 'codigo', 'cantidad'],
            'orden_por_defecto' => 'fecha_caducidad',
            'busqueda' => ['codigo'],
            'filtros' => [
                'variante_id' => '=',
                'producto_id' => ['operador' => 'relacion', 'tabla' => 'productos', 'relacion' => 'variante', 'columna' => 'producto_id'],
            ],
            'alcances' => [
                'caducados' => ['aplicar' => fn (Builder $q) => $q->where('fecha_caducidad', '<', $hoy)],
                'por_caducar' => ['aplicar' => fn (Builder $q) => $q->where('fecha_caducidad', '>=', $hoy)
                    ->whereRaw("inventario_lotes.fecha_caducidad <= {$limite}", [$hoy, $dias])],
            ],
        ]];
    }

    public function contarPorCaducar(int $tenantId, ?int $sucursalId, string $hoy): int
    {
        $dias = ConfiguracionTenant::actual()->dias_aviso_caducidad ?? 30;
        $consulta = InventarioLote::query()
            ->where('tenant_id', $tenantId)
            ->whereHas('variante.producto', fn (Builder $q) => $q->where('tipo', 'inventariable'))
            ->when($sucursalId !== null, fn (Builder $q) => $q->where('sucursal_id', $sucursalId))
            ->where('cantidad', '>', 0)
            ->where('fecha_caducidad', '>=', $hoy);

        return $consulta->whereRaw('fecha_caducidad <= '.$this->limitePara($consulta), [$hoy, $dias])->count();
    }

    /**
     * @param  Builder<InventarioLote>  $consulta
     * @return literal-string
     */
    private function limitePara(Builder $consulta): string
    {
        $diasProducto = '(select productos.dias_aviso_caducidad from productos join producto_variantes on producto_variantes.producto_id = productos.id where producto_variantes.id = inventario_lotes.variante_id)';

        return $consulta->getModel()->getConnection()->getDriverName() === 'sqlite'
            ? "date(?, '+' || coalesce({$diasProducto}, ?) || ' days')"
            : "date_add(?, interval coalesce({$diasProducto}, ?) day)";
    }
}
