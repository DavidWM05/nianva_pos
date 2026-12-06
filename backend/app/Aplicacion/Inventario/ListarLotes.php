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
            ->where('tenant_id', $usuario->tenant_id)
            ->when($sucursal !== null, fn (Builder $q) => $q->where('sucursal_id', $sucursal))
            ->unless($incluirAgotados, fn (Builder $q) => $q->where('cantidad', '>', 0));

        $configuracion = ConfiguracionTenant::actual();
        $hoy = today($configuracion?->zona_horaria)->toDateString();
        $dias = $configuracion?->dias_aviso_caducidad ?? 30;
        $limite = $consulta->getModel()->getConnection()->getDriverName() === 'sqlite'
            ? "date(?, '+' || coalesce(productos.dias_aviso_caducidad, ?) || ' days')"
            : 'date_add(?, interval coalesce(productos.dias_aviso_caducidad, ?) day)';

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
                    ->whereHas('variante.producto', fn (Builder $p) => $p->whereRaw("inventario_lotes.fecha_caducidad <= {$limite}", [$hoy, $dias]))],
            ],
        ]];
    }
}
