<?php

declare(strict_types=1);

namespace App\Modules\GiftCards\Http\Resources;

use App\Modules\GiftCards\Dtos\SaldoGiftCard;
use App\Modules\Nucleo\Support\DecimalApi;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

final class GiftCardSaldoResource extends JsonResource
{
    public function __construct(private readonly SaldoGiftCard $saldo)
    {
        parent::__construct($saldo);
    }

    /** @return array<string, mixed> */
    public function toArray(Request $request): array
    {
        return [
            'saldo' => DecimalApi::dinero($this->saldo->saldo),
            'estado' => $this->saldo->estado,
            'fecha_vencimiento' => $this->saldo->fechaVencimiento,
            'utilizable' => $this->saldo->utilizable,
        ];
    }
}
