<?php

declare(strict_types=1);

namespace App\Modules\Precios\Support;

use Illuminate\Database\Eloquent\Builder;

/** Alcances de vigencia compartidos por Cupones y Reglas de precio. */
final class AlcancesVigencia
{
    /**
     * Declaracion de un alcance de vigencia reutilizable por Cupones y Reglas.
     * `valor` es verdadero porque el parametro recibe un valor con nombre
     * (`vigentes`, `vencidos`, `futuros`), no un booleano.
     *
     * @return array<string, array{parametro: string, valor: bool, aplicar: callable}>
     */
    public static function para(string $filtro = 'vigencia'): array
    {
        return [
            $filtro => [
                'parametro' => "filtro_{$filtro}",
                'valor' => true,
                'aplicar' => function (Builder $consulta) use ($filtro): void {
                    $hoy = now()->toDateString();
                    $valor = request()->query("filtro_{$filtro}");

                    // Misma vigencia que PricingService::vigentes(): una fecha
                    // vacia no limita el rango.
                    if ($valor === 'vigentes') {
                        $consulta->where(fn (Builder $q) => $q->whereNull('fecha_inicio')->orWhereDate('fecha_inicio', '<=', $hoy))
                            ->where(fn (Builder $q) => $q->whereNull('fecha_fin')->orWhereDate('fecha_fin', '>=', $hoy));
                    } elseif ($valor === 'vencidos') {
                        $consulta->whereDate('fecha_fin', '<', $hoy);
                    } elseif ($valor === 'futuros') {
                        $consulta->whereDate('fecha_inicio', '>', $hoy);
                    }
                },
            ],
        ];
    }
}
