<?php

declare(strict_types=1);

namespace App\Modules\Tpv\Http\Controllers;

use App\Aplicacion\Sesion\TerminalDeSesion;
use App\Aplicacion\Ventas\VentasSuspendidas;
use App\Http\Controllers\Controller;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Listado;
use App\Modules\Tpv\Exceptions\TerminalRequeridaException;
use App\Modules\Tpv\Http\Requests\SuspenderVentaRequest;
use App\Modules\Tpv\Http\Resources\VentaSuspendidaResource;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

final class VentaSuspendidaController extends Controller
{
    public function index(Request $request, VentasSuspendidas $suspendidas): AnonymousResourceCollection
    {
        $listado = Listado::aplicar($request, $suspendidas->consulta($this->usuario($request)), [
            'campos_ordenables' => ['created_at'],
            'orden_por_defecto' => 'created_at',
            'direccion_por_defecto' => 'desc',
            'busqueda' => ['etiqueta', ['relacion' => 'cliente', 'columna' => 'nombre']],
        ], []);

        return VentaSuspendidaResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function store(SuspenderVentaRequest $request, TerminalDeSesion $terminalDeSesion, VentasSuspendidas $suspendidas): JsonResponse
    {
        $usuario = $this->usuario($request);
        $terminal = $terminalDeSesion->actual($usuario, $request->hasSession() ? $request->session() : null);
        if ($terminal === null) {
            throw new TerminalRequeridaException;
        }

        $suspendida = $suspendidas->suspender($usuario, $terminal, $request->toDto());

        return (new VentaSuspendidaResource($suspendida))->response()->setStatusCode(201);
    }

    public function show(Request $request, string $suspendida, VentasSuspendidas $suspendidas): VentaSuspendidaResource
    {
        return new VentaSuspendidaResource($suspendidas->buscar($this->usuario($request), $suspendida));
    }

    public function destroy(Request $request, string $suspendida, VentasSuspendidas $suspendidas): Response
    {
        $suspendidas->descartar($this->usuario($request), $suspendida);

        return response()->noContent();
    }

    private function usuario(Request $request): Usuario
    {
        $usuario = $request->user();
        abort_unless($usuario instanceof Usuario, 401);

        return $usuario;
    }
}
