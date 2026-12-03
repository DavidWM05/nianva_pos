<?php

declare(strict_types=1);

namespace Tests\Feature\Seguridad;

use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class RutaImagenFirmadaTest extends TestCase
{
    public function test_la_ruta_es_de_lectura_firmada_limitada_y_sin_autenticacion(): void
    {
        $ruta = Route::getRoutes()->getByName('productos.imagen.ver');
        $this->assertNotNull($ruta);
        $this->assertSame(['GET', 'HEAD'], $ruta->methods()); // Laravel registra HEAD implícitamente para GET.

        $middlewares = $ruta->gatherMiddleware();
        $this->assertContains('signed', $middlewares);
        $this->assertTrue(collect($middlewares)->contains(
            fn ($middleware) => is_string($middleware) && str_starts_with($middleware, 'throttle:'),
        ));
        $this->assertNotContains('auth:sanctum', $middlewares);
    }
}
