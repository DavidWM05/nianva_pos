<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Enums;

enum PerfilOperativoTpv: string
{
    case Retail = 'retail';
    case Tecnico = 'tecnico';
    case Rapida = 'rapida';
    case Medida = 'medida';
    case General = 'general';
}
