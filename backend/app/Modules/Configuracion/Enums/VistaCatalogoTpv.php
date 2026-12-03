<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Enums;

enum VistaCatalogoTpv: string
{
    case Cuadricula = 'cuadricula';
    case Lista = 'lista';
    case Express = 'express';
}
