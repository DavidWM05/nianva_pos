<?php

declare(strict_types=1);

namespace App\Modules\GiftCards\Dtos;

final readonly class ConsultarSaldoGiftCardDto
{
    public function __construct(public int $tenantId, public string $codigo) {}
}
