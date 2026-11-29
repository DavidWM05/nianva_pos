<?php

declare(strict_types=1);

namespace Tests\Feature\Arquitectura;

use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Database\Seeders\NucleoRolesPermisosSeeder;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\FuenteConcesion;
use App\Modules\Nucleo\Services\FuenteConcesionLocal;
use App\Modules\Nucleo\Services\Planes;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

final class FeaturesPorRutaTest extends TestCase
{
    use RefreshDatabase;

    private const EXCEPCIONES = [
        'multisucursal' => 'Sin ruta HTTP de alta todavía; la guarda vive en la acción de aprovisionamiento; la ruta llega con el encargo del alta de sucursal.',
    ];

    private const RUTAS = [
        'tpv' => 'ventas',
        'catalogo' => 'productos',
        'caja' => 'caja/actual',
        'inventario' => 'producto-variantes/{variante}/kardex',
        'compras_proveedores' => 'proveedores',
        'devoluciones' => 'devoluciones',
        'reportes' => 'inicio/resumen',
        'administracion' => 'usuarios',
        'multicaja' => 'caja/remotas',
        'clientes' => 'clientes',
        'apartados' => 'apartados',
        'cupones_promociones_mayoreo' => 'cupones',
        'credito_clientes' => 'cuentas-cobrar',
        'cotizaciones' => 'cotizaciones',
        'notas_credito' => 'notas-credito',
        'gift_cards' => 'gift-cards',
        'reportes_csv' => 'ventas/reporte/exportar',
        'cxp' => 'cuentas-pagar',
        'ventas_plazos' => 'planes-pago-cliente',
        'produccion' => 'insumos',
    ];

    public function test_cada_feature_instalada_tiene_evidencia_y_las_guardas_son_conocidas(): void
    {
        $catalogo = [...Planes::BASICO, ...Planes::AVANZADO, ...Planes::PRO];
        $this->assertEqualsCanonicalizing($catalogo, [...array_keys(self::RUTAS), ...array_keys(self::EXCEPCIONES)]);
        $conocidas = [...$catalogo, ...Planes::CONGELADAS];

        foreach (Route::getRoutes() as $ruta) {
            foreach ($ruta->gatherMiddleware() as $middleware) {
                if (str_starts_with($middleware, 'feature:')) {
                    foreach (explode(',', substr($middleware, strlen('feature:'))) as $clave) {
                        if ($clave === 'central') {
                            continue;
                        }
                        $this->assertContains($clave, $conocidas, $ruta->uri());
                        $this->assertArrayNotHasKey($clave, self::EXCEPCIONES, 'Ya hay ruta para '.$clave.': '.$ruta->uri());
                    }
                }
            }
        }
    }

    /** @return array<string, array{string, string}> */
    public static function features(): array
    {
        $casos = [];
        foreach (self::RUTAS as $feature => $ruta) {
            $casos[$feature] = [$feature, $ruta];
        }

        return $casos;
    }

    #[DataProvider('features')]
    public function test_plan_sin_feature_rechaza_la_ruta(string $feature, string $ruta): void
    {
        $uri = 'api/v1/'.$ruta;
        $rutaRegistrada = collect(Route::getRoutes()->getRoutes())->first(
            fn ($registrada) => $registrada->uri() === $uri && in_array('GET', $registrada->methods(), true),
        );
        $this->assertNotNull($rutaRegistrada, $uri);

        $guardas = [];
        foreach ($rutaRegistrada->gatherMiddleware() as $middleware) {
            if (str_starts_with($middleware, 'feature:')) {
                array_push($guardas, ...explode(',', substr($middleware, strlen('feature:'))));
            } elseif (str_starts_with($middleware, 'modulo:')) {
                $guardas[] = Planes::MODULOS[substr($middleware, strlen('modulo:'))];
            }
        }
        $this->assertContains($feature, $guardas, $uri);

        $this->app->bind(FuenteConcesion::class, FuenteConcesionLocal::class);
        $this->seed(NucleoRolesPermisosSeeder::class);
        $admin = Usuario::factory()->admin()->create(['two_factor_confirmed_at' => now()]);
        config(['planes.concesiones.'.$admin->tenant_id => [
            'plan_codigo' => 'a_medida',
            'features' => array_values(array_diff([...Planes::BASICO, ...Planes::AVANZADO, ...Planes::PRO], [$feature])),
            'cuotas' => ['terminales' => 5, 'sucursales' => 1],
        ]]);

        if (str_contains($uri, '{variante}')) {
            $producto = Producto::factory()->create(['tenant_id' => $admin->tenant_id]);
            $variante = ProductoVariante::factory()->create(['producto_id' => $producto->id, 'tenant_id' => $admin->tenant_id]);
            $uri = str_replace('{variante}', (string) $variante->getRouteKey(), $uri);
        }

        $this->actingAs($admin)->getJson('/'.$uri)->assertForbidden()
            ->assertJsonPath('error_code', 'feature_no_concedida')
            ->assertJsonPath('feature', $feature);
    }
}
