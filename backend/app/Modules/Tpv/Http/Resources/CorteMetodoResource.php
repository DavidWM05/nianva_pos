<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Resources;

use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Tpv\Models\CajaCierreMetodo;
use App\Modules\Tpv\Support\EsperadoDeCaja;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin CajaCierreMetodo */
final class CorteMetodoResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'metodo_pago_id' => (int) $this->metodo_pago_id,
            'nombre' => (string) $this->metodoPago?->getAttribute('nombre'),
            'total_teorico' => $this->when(EsperadoDeCaja::visible($request), fn () => DecimalApi::dinero($this->total_teorico)),
            'monto_contado' => DecimalApi::dinero($this->monto_contado),
            'diferencia' => $this->when(EsperadoDeCaja::visible($request), fn () => DecimalApi::dinero($this->diferencia)),
            'tipo' => (string) $this->metodoPago?->getAttribute('tipo'),
            'monto_conciliado' => $this->monto_conciliado === null ? null : DecimalApi::dinero($this->monto_conciliado),
            'diferencia_conciliada' => $this->when(EsperadoDeCaja::visible($request), fn () => $this->diferencia_conciliada === null ? null : DecimalApi::dinero($this->diferencia_conciliada)),
            'conciliado_por' => $this->conciliado_por,
            'conciliado_en' => $this->conciliado_en,
            'nota_conciliacion' => $this->nota_conciliacion,
        ];
    }
}
