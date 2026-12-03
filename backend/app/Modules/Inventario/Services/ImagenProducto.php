<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Services;

use App\Modules\Inventario\Models\Producto;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Symfony\Component\HttpFoundation\StreamedResponse;

final class ImagenProducto
{
    public static function enlace(Producto $producto): ?string
    {
        if ($producto->imagen_archivo === null) {
            return $producto->imagen_url;
        }

        return URL::temporarySignedRoute('productos.imagen.ver', now()->addMinutes(config()->integer('imagenes-productos.vigencia_minutos')), [
            'producto' => $producto->getKey(),
            'version' => pathinfo($producto->imagen_archivo, PATHINFO_FILENAME),
            'tenant' => $producto->tenant_id,
        ]);
    }

    public function mostrar(int $productoId, string $version, int $tenantId): StreamedResponse
    {
        $producto = Producto::sinTenant()->where('tenant_id', $tenantId)->whereKey($productoId)->firstOrFail();
        $ruta = $producto->imagen_archivo;
        abort_if($ruta === null || pathinfo($ruta, PATHINFO_FILENAME) !== $version, 404);

        $disco = Storage::disk(config()->string('imagenes-productos.disco'));
        abort_unless($disco->exists($ruta), 404);

        $tipo = match (strtolower(pathinfo($ruta, PATHINFO_EXTENSION))) {
            'jpg', 'jpeg' => 'image/jpeg',
            'png' => 'image/png',
            'webp' => 'image/webp',
            default => abort(404),
        };

        return $disco->response($ruta, null, [
            'Content-Type' => $tipo,
            'Cache-Control' => 'private, max-age=0, must-revalidate',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
