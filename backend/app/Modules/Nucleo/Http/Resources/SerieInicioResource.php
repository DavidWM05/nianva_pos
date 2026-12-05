<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Http\Resources;

use App\Modules\Nucleo\Support\DecimalApi;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * UI-22: serie de ventas del Inicio. `fecha` es AAAA-MM-DD por día o AAAA-MM por mes.
 *
 * @property-read array{periodo: string, agrupacion: string, desde: string, hasta: string, puntos: list<array{fecha: string, vendido: string, ventas_netas_comerciales: string}>} $resource
 */
final class SerieInicioResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            /** @var '7d'|'30d'|'12m' */
            'periodo' => (string) $this->resource['periodo'],
            /** @var 'dia'|'mes' */
            'agrupacion' => (string) $this->resource['agrupacion'],
            'desde' => (string) $this->resource['desde'],
            'hasta' => (string) $this->resource['hasta'],
            /** @var list<array{fecha: string, vendido: string, ventas_netas_comerciales: string}> */
            'puntos' => array_map(static fn (array $punto): array => [
                'fecha' => (string) $punto['fecha'],
                'vendido' => DecimalApi::dinero($punto['vendido']),
                'ventas_netas_comerciales' => DecimalApi::dinero($punto['ventas_netas_comerciales']),
            ], $this->resource['puntos']),
        ];
    }
}
