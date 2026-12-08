<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Controllers;

use App\Aplicacion\Inventario\CancelarTraspaso;
use App\Aplicacion\Inventario\ConsultarTraspaso;
use App\Aplicacion\Inventario\EnviarTraspaso;
use App\Aplicacion\Inventario\RecibirTraspaso;
use App\Http\Controllers\Controller;
use App\Modules\Inventario\Http\Requests\EnviarTraspasoRequest;
use App\Modules\Inventario\Http\Requests\RecibirTraspasoRequest;
use App\Modules\Inventario\Http\Resources\ImpresoTraspasoResource;
use App\Modules\Inventario\Http\Resources\SucursalTraspasoResource;
use App\Modules\Inventario\Http\Resources\TraspasoResource;
use App\Modules\Inventario\Models\Traspaso;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Listado;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class TraspasoController extends Controller
{
    #[QueryParameter('page', type: 'integer')]
    #[QueryParameter('rows', type: 'integer')]
    #[QueryParameter('q', type: 'string')]
    #[QueryParameter('sort_field', type: 'string')]
    #[QueryParameter('sort_order', type: 'string')]
    #[QueryParameter('filtro_estado', type: 'string')]
    #[QueryParameter('filtro_sucursal_origen_id', type: 'integer')]
    #[QueryParameter('filtro_sucursal_destino_id', type: 'integer')]
    public function index(Request $request, ConsultarTraspaso $consulta): AnonymousResourceCollection
    {
        $listado = Listado::aplicar($request, $consulta->consulta($this->usuario($request)), [
            'campos_ordenables' => ['folio', 'enviado_en', 'estado'],
            'orden_por_defecto' => 'enviado_en',
            'direccion_por_defecto' => 'desc',
            'busqueda' => ['folio'],
            'filtros' => ['estado' => '=', 'sucursal_origen_id' => '=', 'sucursal_destino_id' => '='],
        ], ['ver' => true]);

        return TraspasoResource::collection($listado['items'])->additional(['meta' => $listado['meta']]);
    }

    public function show(Request $request, Traspaso $traspaso, ConsultarTraspaso $consulta): TraspasoResource
    {
        return new TraspasoResource($consulta->ejecutar($this->usuario($request), $traspaso->ulid));
    }

    /** C4: sucursales activas para elegir el destino y filtrar el listado. */
    public function sucursales(Request $request, ConsultarTraspaso $consulta): AnonymousResourceCollection
    {
        return SucursalTraspasoResource::collection($consulta->sucursales($this->usuario($request)));
    }

    /** C4 (UI-12): la foto para imprimir la remisión, con la misma visibilidad que el detalle. */
    public function impreso(Request $request, Traspaso $traspaso, ConsultarTraspaso $consulta): ImpresoTraspasoResource
    {
        return new ImpresoTraspasoResource($consulta->ejecutar($this->usuario($request), $traspaso->ulid));
    }

    public function store(EnviarTraspasoRequest $request, EnviarTraspaso $enviar): TraspasoResource
    {
        return new TraspasoResource($enviar->ejecutar($request->toDto()));
    }

    public function recibir(RecibirTraspasoRequest $request, Traspaso $traspaso, RecibirTraspaso $recibir): TraspasoResource
    {
        return new TraspasoResource($recibir->ejecutar($this->usuario($request), $traspaso->ulid, $request->toDto()));
    }

    public function cancelar(Request $request, Traspaso $traspaso, CancelarTraspaso $cancelar): TraspasoResource
    {
        return new TraspasoResource($cancelar->ejecutar($this->usuario($request), $traspaso->ulid));
    }

    private function usuario(Request $request): Usuario
    {
        $usuario = $request->user();
        abort_unless($usuario instanceof Usuario, 401);

        return $usuario;
    }
}
