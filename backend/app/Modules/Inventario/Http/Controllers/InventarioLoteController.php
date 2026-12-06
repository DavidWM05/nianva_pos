<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Controllers;

use App\Aplicacion\Inventario\ListarLotes;
use App\Http\Controllers\Controller;
use App\Modules\Inventario\Http\Resources\InventarioLoteResource;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Listado;
use App\Modules\Nucleo\Support\SucursalOperacion;
use Dedoc\Scramble\Attributes\QueryParameter;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

final class InventarioLoteController extends Controller
{
    #[QueryParameter('page', type: 'integer')]
    #[QueryParameter('rows', type: 'integer')]
    #[QueryParameter('q', type: 'string', description: 'Busca por código de lote.')]
    #[QueryParameter('sort_field', type: 'string')]
    #[QueryParameter('sort_order', type: 'string')]
    #[QueryParameter('filtro_sucursal_id', type: 'integer')]
    #[QueryParameter('filtro_variante_id', type: 'integer')]
    #[QueryParameter('filtro_producto_id', type: 'integer')]
    #[QueryParameter('filtro_por_caducar', type: 'boolean')]
    #[QueryParameter('filtro_caducados', type: 'boolean')]
    #[QueryParameter('filtro_incluir_agotados', type: 'boolean')]
    public function index(Request $request, ListarLotes $listar): AnonymousResourceCollection
    {
        $usuario = $request->user();
        abort_unless($usuario instanceof Usuario, 401);
        $solicitada = $request->query('filtro_sucursal_id');
        $sucursal = SucursalOperacion::paraFiltro($usuario, is_string($solicitada) && ctype_digit($solicitada) ? (int) $solicitada : null);
        [$consulta, $declaracion] = $listar->ejecutar($usuario, $sucursal, $request->boolean('filtro_incluir_agotados'));
        $resultado = Listado::aplicar($request, $consulta, $declaracion, ['ver' => true]);

        return InventarioLoteResource::collection($resultado['items'])->additional(['meta' => $resultado['meta']]);
    }
}
