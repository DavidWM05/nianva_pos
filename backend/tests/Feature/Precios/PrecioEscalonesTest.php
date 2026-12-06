<?php

declare(strict_types=1);

namespace Tests\Feature\Precios;

use App\Modules\Inventario\Models\Presentacion;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\FuenteConcesion;
use App\Modules\Nucleo\Services\Planes;
use App\Modules\Precios\Models\Cupon;
use App\Modules\Precios\Models\ListaPrecio;
use App\Modules\Precios\Models\ListaPrecioItem;
use App\Modules\Precios\Models\ReglaPrecio;
use App\Modules\Precios\Services\PricingService;
use App\Modules\Precios\Support\Carrito;
use App\Modules\Precios\Support\ContextoPrecio;
use App\Modules\Precios\Support\LineaCarrito;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

final class PrecioEscalonesTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->prepararNegocio(['reglas_precio.ver', 'reglas_precio.editar', 'ventas.crear', 'ventas.ver']);
        $this->actingAs($this->usuario);
        $this->seleccionarTerminalDeCaja();
    }

    private function ruta(): string
    {
        return '/api/v1/producto-variantes/'.$this->variante->id.'/escalones';
    }

    public function test_reemplaza_y_borra_escalones_y_cotiza_la_cantidad_agregada(): void
    {
        $escalones = [
            ['cantidad_minima' => '12.000', 'precio' => '80.00'],
            ['cantidad_minima' => '20.000', 'precio' => '70.00'],
        ];
        $this->putJson($this->ruta(), ['escalones' => array_reverse($escalones)])->assertOk()->assertJsonPath('data', $escalones);
        $this->getJson($this->ruta())->assertOk()->assertJsonPath('data', $escalones);

        $this->postJson('/api/v1/ventas/cotizar', [
            'items' => array_fill(0, 2, ['variante_id' => $this->variante->id, 'cantidad' => 6]),
        ])->assertOk()->assertJsonPath('data.items.0.mayoreo_desde', '12.000')
            ->assertJsonPath('data.items.1.mayoreo_desde', '12.000')
            ->assertJsonPath('data.items.0.precio_unitario', '80.00');

        $cantidades = [11, 12, 24];
        foreach ($cantidades as $cantidad) {
            $precio = match ($cantidad) {
                11 => '100.00', 12 => '80.00', 24 => '70.00',
            };
            $this->postJson('/api/v1/ventas/cotizar', [
                'items' => [['variante_id' => $this->variante->id, 'cantidad' => $cantidad]],
            ])->assertOk()->assertJsonPath('data.items.0.precio_unitario', $precio);
        }

        $this->putJson($this->ruta(), ['escalones' => []])->assertOk()->assertJsonPath('data', []);
        $this->postJson('/api/v1/ventas/cotizar', [
            'items' => [['variante_id' => $this->variante->id, 'cantidad' => 12]],
        ])->assertOk()->assertJsonPath('data.items.0.mayoreo_desde', null)
            ->assertJsonPath('data.items.0.precio_unitario', '100.00');
    }

    public static function invalidos(): array
    {
        return [
            'cantidad mínima' => [[['cantidad_minima' => 1, 'precio' => 20]], 0],
            'precio positivo' => [[['cantidad_minima' => 2, 'precio' => 0]], 0],
            'umbral repetido' => [[['cantidad_minima' => 2, 'precio' => 20], ['cantidad_minima' => 2, 'precio' => 19]], 1],
            'precio decreciente' => [[['cantidad_minima' => 2, 'precio' => 20], ['cantidad_minima' => 3, 'precio' => 20]], 1],
            'máximo cinco' => [array_fill(0, 6, ['cantidad_minima' => 2, 'precio' => 20]), 5],
        ];
    }

    #[DataProvider('invalidos')]
    public function test_rechaza_escalones_invalidos(array $escalones, int $indice): void
    {
        $this->putJson($this->ruta(), ['escalones' => $escalones])->assertUnprocessable()
            ->assertJsonPath('error_code', 'escalones_invalidos')->assertJsonPath('indice', $indice);
    }

    public function test_requiere_los_permisos_de_lectura_y_edicion(): void
    {
        $usuario = Usuario::factory()->create(['tenant_id' => $this->tenant->id, 'sucursal_id' => $this->sucursal->id]);
        $this->withHeader('Referer', '')->actingAs($usuario, 'sanctum');

        $this->getJson($this->ruta())->assertForbidden();
        $this->putJson($this->ruta(), ['escalones' => []])->assertForbidden();
    }

    public function test_oculta_una_variante_de_otro_tenant(): void
    {
        $this->getJson('/api/v1/producto-variantes/'.$this->varianteB->id.'/escalones')->assertNotFound();
    }

    public function test_las_presentaciones_sin_precio_propio_cuentan_por_su_factor_y_las_otras_no(): void
    {
        $this->putJson($this->ruta(), ['escalones' => [['cantidad_minima' => 12, 'precio' => 80]]])->assertOk();
        $datos = ['tenant_id' => $this->tenant->id, 'variante_id' => $this->variante->id, 'factor' => 6];
        $caja = Presentacion::factory()->create([...$datos, 'precio_venta' => null]);
        $paquete = Presentacion::factory()->create([...$datos, 'precio_venta' => '550.00']);

        $cotizar = fn (int $presentacion) => $this->postJson('/api/v1/ventas/cotizar', [
            'items' => [
                ['variante_id' => $this->variante->id, 'cantidad' => 6],
                ['variante_id' => $this->variante->id, 'cantidad' => 1, 'presentacion_id' => $presentacion],
            ],
        ]);
        $respuesta = $cotizar($caja->id)->assertOk()->assertJsonPath('data.items.0.mayoreo_desde', '12.000');
        $this->assertSame('480.00', $respuesta->json('data.items.0.precio_unitario'), $respuesta->getContent());
        $cotizar($paquete->id)->assertOk()->assertJsonPath('data.items.0.mayoreo_desde', null)
            ->assertJsonPath('data.items.1.mayoreo_desde', null)->assertJsonPath('data.items.0.precio_unitario', '550.00');
    }

    public function test_la_lista_gana_y_las_promociones_y_el_cupon_respetan_el_escalon(): void
    {
        $this->putJson($this->ruta(), ['escalones' => [['cantidad_minima' => 12, 'precio' => 80]]])->assertOk();
        ReglaPrecio::factory()->create(['tenant_id' => $this->tenant->id, 'aplica_a' => 'variante',
            'variante_id' => $this->variante->id, 'tipo' => 'porcentaje', 'porcentaje' => '10.00']);
        Cupon::factory()->create(['tenant_id' => $this->tenant->id, 'codigo' => 'MAYOREO', 'tipo' => 'porcentaje', 'porcentaje' => '10.00']);
        $lista = ListaPrecio::factory()->create(['tenant_id' => $this->tenant->id]);
        ListaPrecioItem::factory()->create(['tenant_id' => $this->tenant->id, 'lista_precio_id' => $lista->id,
            'producto_id' => null, 'variante_id' => $this->variante->id, 'precio' => '90.00']);
        $cotizar = fn (?int $listaId) => app(PricingService::class)->cotizar(
            new Carrito([new LineaCarrito($this->variante->id, 12)], 'MAYOREO'),
            new ContextoPrecio($this->tenant->id, $this->sucursal->id, null, CarbonImmutable::now(), $listaId),
        );
        $mayoreo = $cotizar(null);
        $this->assertEqualsWithDelta(777.60, $mayoreo->total, 0.001);
        $porLista = $cotizar($lista->id);
        $this->assertNull($porLista->lineas[0]->mayoreoDesde());
        $this->assertSame(90.0, $porLista->lineas[0]->precioBase);
    }

    public function test_sin_feature_las_rutas_se_rechazan_y_el_precio_se_mantiene(): void
    {
        $this->putJson($this->ruta(), ['escalones' => [['cantidad_minima' => 12, 'precio' => 80]]])->assertOk();
        app()->instance(FuenteConcesion::class, new class implements FuenteConcesion
        {
            public function para(int $tenantId): array
            {
                return ['plan_codigo' => 'basico', 'features' => Planes::BASICO, 'cuotas' => ['terminales' => 1, 'sucursales' => 1]];
            }
        });

        $this->getJson($this->ruta())->assertForbidden()->assertJsonPath('error_code', 'feature_no_concedida');
        $this->putJson($this->ruta(), ['escalones' => []])->assertForbidden()->assertJsonPath('error_code', 'feature_no_concedida');
        $this->postJson('/api/v1/ventas/cotizar', [
            'items' => [['variante_id' => $this->variante->id, 'cantidad' => 12]],
        ])->assertOk()->assertJsonPath('data.items.0.mayoreo_desde', null)->assertJsonPath('data.items.0.precio_unitario', '100.00');
    }

    public function test_la_venta_y_su_ticket_conservan_el_umbral_despues_de_reemplazar_los_escalones(): void
    {
        $this->putJson($this->ruta(), ['escalones' => [['cantidad_minima' => 12, 'precio' => 80]]])->assertOk();
        $id = $this->postJson('/api/v1/ventas', [
            'cliente_id' => $this->cliente->ulid,
            'items' => [['variante_id' => $this->variante->id, 'cantidad' => 12]],
            'pagos' => [['metodo_pago_id' => $this->metodoPago->id, 'monto' => 960]],
        ])->assertCreated()->json('data.id');
        $this->assertDatabaseHas('venta_detalles', ['variante_id' => $this->variante->id, 'mayoreo_desde' => 12]);
        $this->putJson($this->ruta(), ['escalones' => []])->assertOk();
        $this->getJson('/api/v1/ventas/'.$id.'/impreso')->assertOk()->assertJsonPath('data.lineas.0.mayoreo_desde', '12.000');
    }
}
