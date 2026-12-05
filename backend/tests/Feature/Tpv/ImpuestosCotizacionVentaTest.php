<?php

declare(strict_types=1);

namespace Tests\Feature\Tpv;

use App\Modules\Nucleo\Support\Dinero;
use App\Modules\Precios\Database\Factories\ReglaPrecioFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

final class ImpuestosCotizacionVentaTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->prepararNegocio(['ventas.crear', 'ventas.ver']);
        $this->seleccionarTerminalDeCaja();
        $this->actingAs($this->usuario);
    }

    public function test_publica_la_misma_tasa_y_el_mismo_impuesto_que_la_linea_registrada(): void
    {
        $this->producto->update(['tasa_iva' => '8.2500']);

        $payload = $this->payloadVenta();
        $cotizacion = $this->postJson('/api/v1/ventas/cotizar', ['items' => $payload['items']])->assertOk();
        $venta = $this->postJson('/api/v1/ventas', $payload)->assertCreated()
            ->assertJsonPath('data.detalles.0.tasa_impuesto', '8.2500')
            ->assertJsonPath('data.detalles.0.impuesto', '7.62');

        $cotizacion->assertJsonPath('data.items.0.tasa_impuesto', $venta->json('data.detalles.0.tasa_impuesto'))
            ->assertJsonPath('data.items.0.impuesto', $venta->json('data.detalles.0.impuesto'));
    }

    public function test_el_producto_exento_con_descuento_de_regla_publica_cero(): void
    {
        $this->producto->update(['tasa_iva' => '0.0000', 'exento_iva' => true]);
        ReglaPrecioFactory::new()->create(['tenant_id' => $this->tenant->id, 'porcentaje' => 10]);

        $payload = $this->payloadVenta([
            'pagos' => [['metodo_pago_id' => $this->metodoPago->id, 'monto' => '90.00']],
        ]);
        $cotizacion = $this->postJson('/api/v1/ventas/cotizar', ['items' => $payload['items']])->assertOk();
        $venta = $this->postJson('/api/v1/ventas', $payload)->assertCreated()
            ->assertJsonPath('data.detalles.0.descuento_aplicado', '10.00')
            ->assertJsonPath('data.detalles.0.tasa_impuesto', '0.0000')
            ->assertJsonPath('data.detalles.0.impuesto', '0.00');

        $cotizacion->assertJsonPath('data.items.0.descuento_aplicado', '10.00')
            ->assertJsonPath('data.items.0.subtotal', '90.00')
            ->assertJsonPath('data.items.0.tasa_impuesto', $venta->json('data.detalles.0.tasa_impuesto'))
            ->assertJsonPath('data.items.0.impuesto', $venta->json('data.detalles.0.impuesto'))
            ->assertJsonPath('data.impuesto', '0.00');
    }

    public function test_el_total_suma_los_impuestos_redondeados_de_las_lineas_registradas(): void
    {
        $this->producto->update(['precio_venta' => '0.04', 'tasa_iva' => '16.0000']);
        $payload = $this->payloadVenta([
            'items' => [
                ['variante_id' => $this->variante->id, 'cantidad' => 1],
                ['variante_id' => $this->varianteExtra->id, 'cantidad' => 1],
            ],
            'pagos' => [['metodo_pago_id' => $this->metodoPago->id, 'monto' => '0.08']],
        ]);

        $cotizacion = $this->postJson('/api/v1/ventas/cotizar', ['items' => $payload['items']])->assertOk();
        $venta = $this->postJson('/api/v1/ventas', $payload)->assertCreated()
            ->assertJsonPath('data.detalles.0.impuesto', '0.01')
            ->assertJsonPath('data.detalles.1.impuesto', '0.01');

        $total = Dinero::desde($venta->json('data.detalles.0.impuesto'))
            ->sumar(Dinero::desde($venta->json('data.detalles.1.impuesto')));

        $cotizacion->assertJsonPath('data.impuesto', $total->aCadena())
            ->assertJsonPath('data.items.0.impuesto', '0.01')
            ->assertJsonPath('data.items.1.impuesto', '0.01');
    }
}
