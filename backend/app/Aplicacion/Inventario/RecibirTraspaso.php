<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Dtos\LineasTraspaso;
use App\Modules\Inventario\Models\Traspaso;
use App\Modules\Nucleo\Models\Usuario;

final class RecibirTraspaso
{
    public function __construct(private readonly CerrarTraspaso $cierre) {}

    public function ejecutar(Usuario $usuario, string $ulid, LineasTraspaso $lineas): Traspaso
    {
        return $this->cierre->ejecutar($usuario, $ulid, $lineas);
    }
}
