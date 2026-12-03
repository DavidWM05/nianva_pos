<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Http\Requests;

final class GuardarConfiguracionTpvTerminalRequest extends GuardarConfiguracionTpvRequest
{
    protected function hereda(): bool
    {
        return true;
    }
}
