<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Controllers;

use App\Aplicacion\Inventario\ActualizarImagenProducto;
use App\Http\Controllers\Controller;
use App\Modules\Inventario\Http\Requests\GuardarImagenProductoRequest;
use App\Modules\Inventario\Http\Resources\ProductoResource;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Services\ImagenProducto;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ImagenProductoController extends Controller
{
    public function __construct(private readonly ActualizarImagenProducto $actualizar) {}

    public function show(Request $request, int $producto, string $version, ImagenProducto $imagen): StreamedResponse
    {
        return $imagen->mostrar($producto, $version, $request->integer('tenant'));
    }

    public function store(GuardarImagenProductoRequest $request, Producto $producto): ProductoResource
    {
        return new ProductoResource($this->actualizar->store($request->toDto(), $producto));
    }

    public function destroy(Producto $producto): ProductoResource
    {
        return new ProductoResource($this->actualizar->destroy($producto));
    }
}
