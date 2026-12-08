<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Controllers;

use App\Aplicacion\Caja\AnularMovimientoEfectivo;
use App\Aplicacion\Caja\ConsultarMovimientoEfectivo;
use App\Aplicacion\Caja\ListarMovimientosEfectivo;
use App\Aplicacion\Caja\RegistrarMovimientoEfectivo;
use App\Aplicacion\Sesion\TerminalDeSesion;
use App\Modules\Nucleo\Http\Support\OperacionSupervisorHttp;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Tpv\Http\Requests\AnularMovimientoEfectivoRequest;
use App\Modules\Tpv\Http\Requests\ListarMovimientosEfectivoRequest;
use App\Modules\Tpv\Http\Requests\RegistrarMovimientoEfectivoRequest;
use App\Modules\Tpv\Http\Resources\MovimientoEfectivoResource;
use App\Modules\Tpv\Models\MovimientoEfectivo;
use Dedoc\Scramble\Attributes\HeaderParameter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class MovimientoEfectivoController
{
    public function porCaja(ListarMovimientosEfectivoRequest $request, ListarMovimientosEfectivo $listar): AnonymousResourceCollection
    {
        $usuario = $request->user();
        abort_unless($usuario instanceof Usuario, 401);

        return MovimientoEfectivoResource::collection($listar->ejecutar($request->toDto(), $usuario));
    }

    public function show(Request $request, MovimientoEfectivo $movimiento, ConsultarMovimientoEfectivo $consultar): MovimientoEfectivoResource
    {
        $usuario = $request->user();
        abort_unless($usuario instanceof Usuario, 401);

        return new MovimientoEfectivoResource($consultar->ejecutar($movimiento, $usuario));
    }

    #[HeaderParameter(OperacionSupervisorHttp::CABECERA, description: 'Autorización si el solicitante no tiene caja.retirar.', type: 'string')]
    public function store(RegistrarMovimientoEfectivoRequest $request, RegistrarMovimientoEfectivo $registrar, TerminalDeSesion $terminalDeSesion): JsonResponse
    {
        $usuario = $request->user();
        abort_unless($usuario instanceof Usuario, 401);
        $terminal = $terminalDeSesion->idSeleccionado($request->hasSession() ? $request->session() : null);
        $movimiento = $registrar->ejecutar($request->toDto(), $usuario, $terminal, OperacionSupervisorHttp::de($request));

        return (new MovimientoEfectivoResource($movimiento))->response()->setStatusCode(201);
    }

    public function anular(AnularMovimientoEfectivoRequest $request, string $movimiento, AnularMovimientoEfectivo $anular): MovimientoEfectivoResource
    {
        $usuario = $request->user();
        abort_unless($usuario instanceof Usuario, 401);

        return new MovimientoEfectivoResource($anular->ejecutar($movimiento, $request->toDto(), $usuario));
    }
}
