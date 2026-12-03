<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Enums;

enum FormatoImpresionTpv: string
{
    case CincuentaYOcho = '58mm';
    case Ochenta = '80mm';
    case Carta = 'carta';
}
