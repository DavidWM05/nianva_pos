<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Http\Support;

use App\Modules\Nucleo\Dtos\OperacionSupervisorDto;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\HuellaSupervisor;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;

final class OperacionSupervisorHttp
{
    public const CABECERA = 'X-Autorizacion-Supervisor';

    public static function de(Request $request): OperacionSupervisorDto
    {
        $usuario = $request->user();
        abort_unless($usuario instanceof Usuario, 401);

        $cabeceras = $request->headers->all(self::CABECERA);
        $tokens = $cabeceras === [] ? [] : array_map(trim(...), explode(',', implode(',', $cabeceras), 3));
        if (count($tokens) > 2) {
            throw ValidationException::withMessages([self::CABECERA => 'Envía como máximo dos autorizaciones de supervisor.']);
        }

        return new OperacionSupervisorDto(
            $usuario,
            $tokens,
            HuellaSupervisor::de($request->all()),
            self::sesion($request),
        );
    }

    public static function sesion(Request $request): ?string
    {
        return $request->hasSession() ? hash('sha256', $request->session()->getId()) : null;
    }
}
