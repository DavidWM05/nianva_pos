<?php

declare(strict_types=1);

namespace Tests\Feature\Arquitectura;

use App\Modules\Nucleo\Database\Seeders\NucleoRolesPermisosSeeder;
use App\Modules\Nucleo\Models\Concerns\BelongsToTenant;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Routing\Route as Ruta;
use Illuminate\Support\Facades\Route;
use ReflectionNamedType;
use Tests\TestCase;
use Throwable;

/**
 * SEG-01: el binding implícito de una ruta (`{modelo}`) debe resolverse con el tenant del usuario.
 * Un registro de otro negocio responde 404 (o 403 si el módulo o la concesión no aplican), nunca 200.
 * Recorre las rutas GET autenticadas con un solo parámetro ligado a un modelo con BelongsToTenant.
 */
final class BindingsConTenantTest extends TestCase
{
    use RefreshDatabase;

    public function test_un_registro_de_otro_negocio_no_se_resuelve_por_la_ruta(): void
    {
        $this->seed(NucleoRolesPermisosSeeder::class);
        $usuario = Usuario::factory()->create();
        $rol = Rol::factory()->create(['tenant_id' => $usuario->tenant_id]);
        $rol->permisos()->attach(Permiso::query()->pluck('id'));
        $usuario->roles()->attach($rol->id);
        $otro = Tenant::factory()->create();

        // Primero se crean los registros ajenos y después se hacen las peticiones: tras la
        // primera petición el TenantContext queda resuelto y filtraría lo que crean las factories.
        $casos = [];
        foreach (Route::getRoutes() as $ruta) {
            $caso = $this->casoDe($ruta);
            if ($caso === null) {
                continue;
            }
            [$parametro, $clase] = $caso;
            try {
                $casos[] = [$ruta, $parametro, $clase::factory()->create(['tenant_id' => $otro->id])];
            } catch (Throwable) {
                // Sin factory o con una que no admite tenant_id explícito: no se puede armar el caso.
                continue;
            }
        }

        $this->assertGreaterThan(20, count($casos), 'El recorrido debería cubrir las rutas de detalle.');

        $this->actingAs($usuario->refresh());
        $resueltas = [];
        foreach ($casos as [$ruta, $parametro, $registro]) {
            /** @var Model $registro */
            $url = '/'.str_replace('{'.$parametro.'}', (string) $registro->getRouteKey(), $ruta->uri());
            // Cada petición real empieza sin tenant resuelto; en el test el singleton sobreviviría.
            $this->app->forgetInstance(TenantContext::class);
            $estado = $this->getJson($url)->status();
            if (! in_array($estado, [403, 404], true)) {
                $resueltas[] = 'GET '.$url.' ('.$registro::class.') -> '.$estado;
            }
        }

        $this->assertSame([], $resueltas, 'Rutas que resuelven un registro de otro negocio.');
    }

    /** @return array{0: string, 1: class-string<Model>}|null */
    private function casoDe(Ruta $ruta): ?array
    {
        if (! in_array('GET', $ruta->methods(), true)
            || ! in_array('auth:sanctum', $ruta->gatherMiddleware(), true)
            || count($ruta->parameterNames()) !== 1) {
            return null;
        }

        $parametro = $ruta->parameterNames()[0];
        foreach ($ruta->signatureParameters(['subClass' => Model::class]) as $firma) {
            $tipo = $firma->getType();
            if ($firma->getName() !== $parametro || ! $tipo instanceof ReflectionNamedType) {
                continue;
            }
            $clase = $tipo->getName();
            if (is_subclass_of($clase, Model::class)
                && in_array(BelongsToTenant::class, class_uses_recursive($clase), true)
                && method_exists($clase, 'factory')) {
                return [$parametro, $clase];
            }
        }

        return null;
    }
}
