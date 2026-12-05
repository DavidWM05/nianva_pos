<?php

declare(strict_types=1);

namespace App\Modules\GiftCards\Http\Requests;

use App\Modules\GiftCards\Dtos\ConsultarSaldoGiftCardDto;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;

final class ConsultarSaldoGiftCardRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return ['codigo' => ['required', 'string', 'max:50']];
    }

    public function toDto(): ConsultarSaldoGiftCardDto
    {
        return new ConsultarSaldoGiftCardDto($this->tenantId(), (string) $this->validated('codigo'));
    }
}
