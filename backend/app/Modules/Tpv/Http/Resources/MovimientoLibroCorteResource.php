<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Resources;

use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Tpv\Models\CajaMovimiento;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin CajaMovimiento */
final class MovimientoLibroCorteResource extends JsonResource
{
    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'id' => (string) $this->ulid,
            'tipo' => (string) $this->tipo,
            'metodo_pago_id' => (int) $this->metodo_pago_id,
            'monto' => DecimalApi::dinero($this->monto),
            'saldo_antes' => DecimalApi::dinero($this->saldo_antes),
            'saldo_despues' => DecimalApi::dinero($this->saldo_despues),
            'fecha' => $this->fecha,
        ];
    }
}
