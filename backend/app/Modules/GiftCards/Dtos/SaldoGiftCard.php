<?php

declare(strict_types=1);

namespace App\Modules\GiftCards\Dtos;

final readonly class SaldoGiftCard
{
    public function __construct(
        public string $saldo,
        public string $estado,
        public ?string $fechaVencimiento,
        public bool $utilizable,
    ) {}
}
