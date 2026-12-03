<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Models\Producto;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

final class ActualizarImagenProducto
{
    public function store(UploadedFile $archivo, Producto $producto): Producto
    {
        $ruta = $archivo->store(
            "productos/{$producto->tenant_id}/{$producto->id}",
            config()->string('imagenes-productos.disco'),
        );
        if ($ruta === false) {
            throw new RuntimeException('No se pudo almacenar la imagen del producto.');
        }

        try {
            return $this->cambiarImagen($producto, $ruta);
        } catch (Throwable $error) {
            Storage::disk(config()->string('imagenes-productos.disco'))->delete($ruta);

            throw $error;
        }
    }

    public function destroy(Producto $producto): Producto
    {
        return $this->cambiarImagen($producto, null);
    }

    private function cambiarImagen(Producto $producto, ?string $ruta): Producto
    {
        return DB::transaction(function () use ($producto, $ruta) {
            $actual = Producto::query()->whereKey($producto->getKey())->lockForUpdate()->firstOrFail();
            $anterior = $actual->imagen_archivo;
            $actual->imagen_archivo = $ruta;
            $actual->imagen_url = null;
            $actual->save();

            if ($anterior !== null) {
                DB::afterCommit(fn () => Storage::disk(config()->string('imagenes-productos.disco'))->delete($anterior));
            }

            return $actual;
        });
    }
}
