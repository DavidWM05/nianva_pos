<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Dtos;

use App\Modules\Nucleo\Models\Usuario;

final readonly class OperacionSupervisorDto
{
    /** @var list<string> */
    public array $tokens;

    /** El primer token: lo usan los consumidores de una sola autorización. */
    public ?string $token;

    /** @param list<string>|string|null $token */
    public function __construct(
        public Usuario $usuario,
        #[\SensitiveParameter] array|string|null $token,
        public string $huella,
        public ?string $sesionHash,
    ) {
        $this->tokens = is_array($token) ? $token : ($token === null ? [] : [$token]);
        $this->token = $this->tokens[0] ?? null;
    }
}
