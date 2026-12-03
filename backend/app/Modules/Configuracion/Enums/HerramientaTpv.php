<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Enums;

enum HerramientaTpv: string
{
    case ConsultaPrecio = 'consulta_precio';
    case Descuentos = 'descuentos';
    case Devoluciones = 'devoluciones';
    case Historial = 'historial';
    case Caja = 'caja';
    case Bloqueo = 'bloqueo';
}
