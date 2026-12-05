<?php

declare(strict_types=1);

namespace Tests\Feature\Tpv;

use App\Modules\Crm\Models\Cliente;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Inventario\Models\Proveedor;
use App\Modules\Nucleo\Models\MetodoPago;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Precios\Models\ListaPrecio;
use App\Modules\Tpv\Models\CajaSesion;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

final class MaestrosActivosOperacionTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    /** @return iterable<string, array{string, string}> */
    public static function operaciones(): iterable
    {
        foreach (['ventas', 'ventas/cotizar', 'apartados', 'cotizaciones', 'compras'] as $ruta) {
            foreach (['producto', 'variante'] as $registro) {
                yield $ruta.' '.$registro => [$ruta, $registro];
            }
        }

        foreach (['ventas', 'ventas/cotizar', 'apartados', 'cotizaciones'] as $ruta) {
            yield $ruta.' lista' => [$ruta, 'lista_precio'];
        }

        foreach (['ventas/cotizar', 'cotizaciones', 'gift-cards'] as $ruta) {
            yield $ruta.' cliente' => [$ruta, 'cliente'];
        }

        yield 'venta metodo' => ['ventas', 'metodo_pago'];
        yield 'compra proveedor' => ['compras', 'proveedor'];

        foreach (['producto', 'variante', 'cliente', 'metodo_pago'] as $registro) {
            yield 'conversion '.$registro => ['convertir', $registro];
        }
    }

    #[DataProvider('operaciones')]
    public function test_rechaza_un_maestro_inactivo_con_error_de_negocio(string $ruta, string $registro): void
    {
        $actor = Usuario::factory()->create();
        $tenantId = $actor->tenant_id;
        $this->darPermisosA($actor, [
            'ventas.crear', 'apartados.crear', 'cotizaciones.crear', 'cotizaciones.ver', 'cotizaciones.convertir',
            'compras.crear', 'gift_cards.emitir', 'precios.elegir_lista',
        ]);
        $this->actingAs($actor->refresh());

        $caja = CajaSesion::factory()->create(['sucursal_id' => $actor->sucursal_id, 'usuario_id' => $actor->id]);
        $this->seleccionarTerminalParaPrueba((int) $caja->terminal_id);
        $producto = Producto::factory()->create(['tenant_id' => $tenantId, 'precio_venta' => 100, 'tasa_iva' => 0]);
        $variante = ProductoVariante::factory()->create(['producto_id' => $producto->id]);
        InventarioStock::factory()->create(['sucursal_id' => $actor->sucursal_id, 'variante_id' => $variante->id, 'stock_actual' => 10]);
        $cliente = Cliente::factory()->create(['tenant_id' => $tenantId]);
        $metodo = MetodoPago::factory()->create(['tenant_id' => $tenantId, 'tipo' => 'efectivo']);
        $proveedor = Proveedor::factory()->create(['tenant_id' => $tenantId]);
        $lista = ListaPrecio::factory()->create(['tenant_id' => $tenantId]);

        $linea = ['variante_id' => $variante->id, 'cantidad' => 1];
        $datos = ['cliente_id' => $cliente->ulid, 'items' => [$linea]];
        $url = '/api/v1/'.$ruta;

        $datos = match ($ruta) {
            'ventas' => $datos + ['pagos' => [['metodo_pago_id' => $metodo->id, 'monto' => 100]]],
            'apartados' => $datos + ['fecha_vencimiento' => now()->addWeek()->toDateString()],
            'compras' => ['proveedor_id' => $proveedor->id, 'items' => [$linea + ['precio_compra' => 20]]],
            'gift-cards' => ['cliente_id' => $cliente->ulid, 'monto' => 100],
            default => $datos,
        };
        if ($registro === 'lista_precio') {
            $datos['lista_precio_id'] = $lista->id;
        }

        if ($ruta === 'convertir') {
            $id = $this->postJson('/api/v1/cotizaciones', $datos)->assertCreated()->json('data.id');
            $url = '/api/v1/cotizaciones/'.$id.'/convertir';
            $datos = ['metodo_pago_id' => $metodo->id];
        }

        $maestro = match ($registro) {
            'producto' => $producto,
            'variante' => $variante,
            'cliente' => $cliente,
            'metodo_pago' => $metodo,
            'proveedor' => $proveedor,
            'lista_precio' => $lista,
        };
        $maestro->update(['activo' => false]);

        if ($ruta === 'convertir') {
            $this->getJson('/api/v1/cotizaciones/'.$id)->assertOk()
                ->assertJsonPath('data.id', $id);
        }
        $this->postJson($url, $datos)->assertUnprocessable()
            ->assertJsonPath('error_code', match ($registro) {
                'lista_precio' => 'lista_precio_no_disponible',
                'variante' => 'variante_inactiva',
                default => $registro.'_inactivo',
            });
    }

    public function test_el_catalogo_y_el_detalle_conservan_los_maestros_inactivos(): void
    {
        $actor = Usuario::factory()->create();
        $tenantId = $actor->tenant_id;
        $this->darPermisosA($actor, ['inventario.ver', 'metodos_pago.ver', 'listas_precio.ver']);
        $this->actingAs($actor->refresh());

        $metodo = MetodoPago::factory()->create(['tenant_id' => $tenantId, 'activo' => false]);
        $lista = ListaPrecio::factory()->create(['tenant_id' => $tenantId, 'activo' => false]);
        $producto = Producto::factory()->create(['tenant_id' => $tenantId, 'activo' => false]);
        $variante = ProductoVariante::factory()->create(['producto_id' => $producto->id, 'activo' => false]);

        $this->getJson('/api/v1/metodos-pago?filtro_activo=&rows=100')->assertOk()
            ->assertJsonFragment(['id' => $metodo->id, 'activo' => false]);
        $this->getJson('/api/v1/precios/listas?filtro_activo=')->assertOk()
            ->assertJsonFragment(['id' => $lista->id, 'activo' => false]);
        $this->getJson('/api/v1/productos?filtro_activo=')->assertOk()
            ->assertJsonFragment(['id' => $producto->id, 'activo' => false]);
        $this->getJson('/api/v1/productos/'.$producto->id)->assertOk()
            ->assertJsonPath('data.variantes.0.id', $variante->id)
            ->assertJsonPath('data.variantes.0.activo', false);
    }
}
