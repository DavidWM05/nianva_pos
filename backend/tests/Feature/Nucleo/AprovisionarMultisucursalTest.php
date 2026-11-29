<?php

declare(strict_types=1);

namespace Tests\Feature\Nucleo;

use App\Aplicacion\Planes\CatalogoSucursales;
use App\Modules\Nucleo\Exceptions\FeatureNoConcedidaException;
use App\Modules\Nucleo\Exceptions\LimitePlanExcedidoException;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Services\FuenteConcesion;
use App\Modules\Nucleo\Services\FuenteConcesionLocal;
use App\Modules\Nucleo\Services\Planes;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

final class AprovisionarMultisucursalTest extends TestCase
{
    use RefreshDatabase;

    public function test_la_segunda_sucursal_exige_cuota_y_feature_y_pro_puede_crearla(): void
    {
        $this->app->bind(FuenteConcesion::class, FuenteConcesionLocal::class);
        $tenant = Tenant::factory()->create();
        Sucursal::factory()->create(['tenant_id' => $tenant->id]);
        $accion = app(CatalogoSucursales::class);

        config(['planes.concesiones' => [], 'planes.instalacion' => null]);
        try {
            $accion->aprovisionar($tenant->id, 'Segunda');
            $this->fail('Básico debe rechazar la segunda sucursal.');
        } catch (LimitePlanExcedidoException $error) {
            $this->assertSame('limite_plan_excedido', $error->errorCode());
        }

        config(['planes.concesiones.'.$tenant->id => [
            'plan_codigo' => 'avanzado',
            'features' => [...Planes::BASICO, ...Planes::AVANZADO],
            'cuotas' => ['terminales' => 3, 'sucursales' => 2],
        ]]);
        try {
            $accion->aprovisionar($tenant->id, 'Segunda');
            $this->fail('Una concesión Avanzado con cuota libre necesita multisucursal.');
        } catch (FeatureNoConcedidaException $error) {
            $this->assertSame('feature_no_concedida', $error->errorCode());
            $this->assertSame('multisucursal', $error->contexto()['feature']);
        }
        $this->assertDatabaseCount('sucursales', 1);

        config(['planes.concesiones.'.$tenant->id => [
            'plan_codigo' => 'pro',
            'features' => [...Planes::BASICO, ...Planes::AVANZADO, ...Planes::PRO],
            'cuotas' => ['terminales' => 10, 'sucursales' => 2],
        ]]);
        $this->assertSame('Segunda', $accion->aprovisionar($tenant->id, 'Segunda')->nombre);
        $this->assertDatabaseCount('sucursales', 2);
    }
}
