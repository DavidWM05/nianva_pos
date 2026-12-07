<?php

declare(strict_types=1);

namespace Tests\Feature\Inventario;

use App\Aplicacion\Inventario\RegistrarCompra;
use App\Aplicacion\Ventas\RegistrarVenta;
use App\Modules\Inventario\Dtos\CompraDto;
use App\Modules\Inventario\Dtos\DatosLote;
use App\Modules\Inventario\Dtos\LineaCompraDto;
use App\Modules\Inventario\Models\ConteoInventario;
use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Kardex;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Tpv\Dtos\CrearVentaDto;
use App\Modules\Tpv\Dtos\LineaVentaDto;
use App\Modules\Tpv\Dtos\PagoDto;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Support\PreparaArq04b;
use Tests\TestCase;

final class ConteoInventarioTest extends TestCase
{
    use PreparaArq04b, RefreshDatabase;

    public function test_crea_un_conteo_ciego_en_borrador_en_la_sucursal_del_usuario(): void
    {
        $tenant = Tenant::factory()->create();
        $sucursal = Sucursal::factory()->for($tenant)->create();
        $usuario = Usuario::factory()->for($tenant)->for($sucursal)->create();
        $rol = Rol::factory()->for($tenant)->create();
        $rol->permisos()->attach(Permiso::firstOrCreate(
            ['nombre' => 'inventario.contar'],
            ['modulo' => 'inventario', 'accion' => 'contar'],
        ));
        $usuario->roles()->attach($rol);

        $this->actingAs($usuario)->postJson('/api/v1/inventario/conteos', ['alcance' => 'total'])
            ->assertCreated()
            ->assertJsonPath('data.estado', 'borrador')
            ->assertJsonPath('data.ciego', true)
            ->assertJsonPath('data.sucursal_id', $sucursal->id);
    }

    public function test_aplica_la_diferencia_sobre_el_stock_posterior_a_la_captura(): void
    {
        $tenant = Tenant::factory()->create();
        $sucursal = Sucursal::factory()->for($tenant)->create();
        $usuario = Usuario::factory()->for($tenant)->for($sucursal)->create();
        $rol = Rol::factory()->for($tenant)->create();
        foreach (['contar', 'aplicar_conteo', 'editar', 'ver'] as $accion) {
            $rol->permisos()->attach(Permiso::firstOrCreate(
                ['nombre' => 'inventario.'.$accion],
                ['modulo' => 'inventario', 'accion' => $accion],
            ));
        }
        $usuario->roles()->attach($rol);
        $producto = Producto::factory()->for($tenant)->create(['maneja_lotes' => false]);
        $variante = ProductoVariante::factory()->for($producto)->create();
        $otra = ProductoVariante::factory()->for($producto)->create();
        $stock = InventarioStock::factory()->create([
            'sucursal_id' => $sucursal->id, 'variante_id' => $variante->id,
            'stock_actual' => 10, 'costo_promedio' => 4,
        ]);
        $sinContar = InventarioStock::factory()->create([
            'sucursal_id' => $sucursal->id, 'variante_id' => $otra->id, 'stock_actual' => 7,
        ]);

        $this->actingAs($usuario);
        $ulid = $this->postJson('/api/v1/inventario/conteos', [
            'alcance' => 'productos', 'producto_ids' => [$producto->id],
        ])->assertCreated()->json('data.id');
        $ruta = "/api/v1/inventario/conteos/{$ulid}";
        $this->putJson($ruta.'/lineas', [
            'modo' => 'reemplazar', 'lineas' => [['variante_id' => $variante->id, 'contado' => 8]],
        ])->assertOk();
        $this->postJson('/api/v1/inventario/movimientos', [
            'variante_id' => $variante->id, 'tipo' => 'salida', 'motivo' => 'merma', 'cantidad' => 3,
        ], ['Idempotency-Key' => (string) Str::ulid()])->assertCreated();

        $llave = ['Idempotency-Key' => (string) Str::ulid()];
        $this->postJson($ruta.'/aplicar', [], $llave)->assertOk()->assertJsonPath('data.estado', 'aplicado');
        $this->postJson($ruta.'/aplicar', [], $llave)->assertOk();
        $this->assertSame(5, $stock->refresh()->stock_actual);
        $this->assertSame(7, $sinContar->refresh()->stock_actual);
        $this->assertDatabaseHas('kardex', [
            'variante_id' => $variante->id, 'motivo' => 'conteo', 'tipo' => 'salida', 'cantidad' => 2,
        ]);
        $this->assertSame(1, Kardex::query()->where('motivo', 'conteo')->count());
    }

    public function test_un_conteo_ciego_oculta_la_foto_y_restringe_el_documento_por_sucursal_y_tenant(): void
    {
        [$usuario, $conteo, $variante] = $this->prepararConteo(['ver', 'contar']);
        $ruta = "/api/v1/inventario/conteos/{$conteo->ulid}";

        $this->actingAs($usuario)->putJson($ruta.'/lineas', [
            'modo' => 'reemplazar',
            'lineas' => [['variante_id' => $variante->id, 'contado' => 8]],
        ])->assertOk()
            ->assertJsonPath('data.lineas.0.contado', '8.000')
            ->assertJsonMissingPath('data.lineas.0.existencia_al_capturar')
            ->assertJsonMissingPath('data.lineas.0.cantidad_diferencia')
            ->assertJsonMissingPath('data.resumen');

        $otraSucursal = Sucursal::factory()->create(['tenant_id' => $usuario->tenant_id]);
        $otroUsuario = Usuario::factory()->for($otraSucursal)->create(['tenant_id' => $usuario->tenant_id]);
        $otroUsuario->roles()->attach($usuario->roles()->firstOrFail());
        $this->actingAs($otroUsuario)->getJson($ruta)->assertNotFound();
        [$ajeno] = $this->prepararConteo(['ver']);
        $this->actingAs($ajeno)->getJson($ruta)->assertNotFound();
    }

    public function test_contar_un_lote_nuevo_publica_el_lote_y_su_movimiento_solo_al_aplicar(): void
    {
        [$usuario, $conteo, $variante] = $this->prepararConteo(['contar', 'aplicar_conteo'], true);
        $ruta = "/api/v1/inventario/conteos/{$conteo->ulid}";
        $this->actingAs($usuario)->putJson($ruta.'/lineas', [
            'modo' => 'reemplazar',
            'lineas' => [[
                'variante_id' => $variante->id, 'contado' => 2, 'lote_codigo' => 'ENCONTRADO', 'fecha_caducidad' => '2028-02',
            ]],
        ])->assertOk()->assertJsonPath('data.lineas.0.existencia_al_capturar', '0.000');

        $this->assertDatabaseMissing('inventario_lotes', ['codigo' => 'ENCONTRADO']);
        $this->postJson($ruta.'/aplicar', [], ['Idempotency-Key' => (string) Str::ulid()])
            ->assertOk()->assertJsonPath('data.resumen.cantidad_sobrante', '2.000');
        $this->assertDatabaseHas('inventario_lotes', [
            'variante_id' => $variante->id, 'codigo' => 'ENCONTRADO', 'fecha_caducidad' => '2028-02-29',
            'caducidad_precision' => 'mes', 'cantidad' => 2,
        ]);
    }

    public function test_marcar_no_contados_a_cero_respeta_las_lineas_ya_capturadas(): void
    {
        [$usuario, $conteo, $variante] = $this->prepararConteo(['contar', 'aplicar_conteo']);
        $otra = ProductoVariante::factory()->create(['producto_id' => $variante->producto_id]);
        InventarioStock::factory()->create([
            'sucursal_id' => $usuario->sucursal_id, 'variante_id' => $otra->id, 'stock_actual' => 7,
        ]);
        $ruta = "/api/v1/inventario/conteos/{$conteo->ulid}";
        $this->actingAs($usuario)->putJson($ruta.'/lineas', [
            'modo' => 'reemplazar',
            'lineas' => [['variante_id' => $variante->id, 'contado' => 8]],
        ])->assertOk();
        $this->postJson($ruta.'/no-contados-a-cero')->assertOk()
            ->assertJsonCount(2, 'data.lineas')->assertJsonFragment(['variante_id' => $otra->id, 'contado' => '0.000']);
        $this->postJson($ruta.'/aplicar', [], ['Idempotency-Key' => (string) Str::ulid()])
            ->assertOk()->assertJsonPath('data.resumen.cantidad_faltante', '9.000');
        $this->postJson($ruta.'/aplicar', [], ['Idempotency-Key' => (string) Str::ulid()])
            ->assertUnprocessable()->assertJsonPath('error_code', 'conteo_no_editable');
        $this->assertDatabaseHas('inventario_stock', ['variante_id' => $variante->id, 'stock_actual' => 8]);
        $this->assertDatabaseHas('inventario_stock', ['variante_id' => $otra->id, 'stock_actual' => 0]);
    }

    public function test_aplicar_con_llave_valida_y_un_id_interno_responde_404(): void
    {
        [$usuario, $conteo] = $this->prepararConteo(['aplicar_conteo']);

        $this->assertSame(1, $conteo->id);
        $this->actingAs($usuario)->postJson('/api/v1/inventario/conteos/1/aplicar', [], [
            'Idempotency-Key' => (string) Str::ulid(),
        ])->assertNotFound();
        $this->assertSame('borrador', $conteo->refresh()->estado);
        $this->assertSame('ulid', $conteo->getRouteKeyName());
    }

    public function test_reaplicar_repite_la_respuesta_solo_con_la_misma_llave(): void
    {
        [$usuario, $conteo, $variante] = $this->prepararConteo(['contar', 'aplicar_conteo']);
        $ruta = "/api/v1/inventario/conteos/{$conteo->ulid}";
        $this->actingAs($usuario)->putJson($ruta.'/lineas', $this->captura($variante->id, 8))->assertOk();

        $llave = $this->llave();
        $primera = $this->postJson($ruta.'/aplicar', [], $llave)->assertOk()->json();
        $this->postJson($ruta.'/aplicar', [], $llave)->assertOk()->assertExactJson($primera);
        $this->postJson($ruta.'/aplicar', [], $this->llave())
            ->assertUnprocessable()->assertJsonPath('error_code', 'conteo_no_editable');
        $this->assertDatabaseHas('inventario_stock', ['variante_id' => $variante->id, 'stock_actual' => 8]);
        $this->assertSame(1, Kardex::query()->where('motivo', 'conteo')->count());
    }

    public function test_cancelar_un_borrador_no_mueve_stock_y_un_aplicado_no_se_edita(): void
    {
        [$usuario, $conteo, $variante] = $this->prepararConteo(['contar', 'aplicar_conteo']);
        $ruta = "/api/v1/inventario/conteos/{$conteo->ulid}";
        $this->actingAs($usuario)->putJson($ruta.'/lineas', $this->captura($variante->id, 8))->assertOk();
        $this->postJson($ruta.'/cancelar', [], $this->llave())->assertOk()->assertJsonPath('data.estado', 'cancelado');
        $this->assertDatabaseHas('inventario_stock', ['variante_id' => $variante->id, 'stock_actual' => 10]);
        $this->assertDatabaseMissing('kardex', ['referencia_id' => $conteo->id, 'motivo' => 'conteo']);

        $aplicado = ConteoInventario::factory()->create([
            'tenant_id' => $usuario->tenant_id, 'sucursal_id' => $usuario->sucursal_id, 'creado_por' => $usuario->id,
        ]);
        $rutaAplicado = "/api/v1/inventario/conteos/{$aplicado->ulid}";
        $this->putJson($rutaAplicado.'/lineas', $this->captura($variante->id, 9))->assertOk();
        $this->postJson($rutaAplicado.'/aplicar', [], $this->llave())->assertOk();
        $this->postJson($rutaAplicado.'/cancelar', [], $this->llave())
            ->assertUnprocessable()->assertJsonPath('error_code', 'conteo_no_editable');
        $this->putJson($rutaAplicado.'/lineas', $this->captura($variante->id, 4))
            ->assertUnprocessable()->assertJsonPath('error_code', 'conteo_no_editable');
        $this->assertDatabaseHas('inventario_stock', ['variante_id' => $variante->id, 'stock_actual' => 9]);
    }

    public function test_suma_y_reemplaza_sobre_una_sola_linea_del_mismo_lote(): void
    {
        [$usuario, $conteo, $variante] = $this->prepararConteo(['contar', 'aplicar_conteo'], true);
        $ruta = "/api/v1/inventario/conteos/{$conteo->ulid}/lineas";
        $this->actingAs($usuario);
        $lote = ['lote_codigo' => 'MISMO', 'fecha_caducidad' => '2028-02'];
        $primera = $this->putJson($ruta, $this->captura($variante->id, 2, lote: $lote))->assertOk()->json('data.lineas.0.id');

        $this->putJson($ruta, $this->captura($variante->id, 3, 'sumar', $lote))->assertOk()
            ->assertJsonCount(1, 'data.lineas')->assertJsonPath('data.lineas.0.id', $primera)
            ->assertJsonPath('data.lineas.0.contado', '5.000');
        $this->putJson($ruta, $this->captura($variante->id, 4, lote: $lote))->assertOk()
            ->assertJsonCount(1, 'data.lineas')->assertJsonPath('data.lineas.0.id', $primera)
            ->assertJsonPath('data.lineas.0.contado', '4.000');
    }

    public function test_otra_sucursal_solo_ve_y_aplica_con_sucursales_todas(): void
    {
        [$usuario, $conteo, $variante] = $this->prepararConteo(['ver', 'contar', 'aplicar_conteo']);
        $ruta = "/api/v1/inventario/conteos/{$conteo->ulid}";
        $this->actingAs($usuario)->putJson($ruta.'/lineas', $this->captura($variante->id, 8))->assertOk();

        $otraSucursal = Sucursal::factory()->create(['tenant_id' => $usuario->tenant_id]);
        $otro = Usuario::factory()->for($otraSucursal)->create(['tenant_id' => $usuario->tenant_id]);
        $rol = $usuario->roles()->firstOrFail();
        $otro->roles()->attach($rol);
        $this->actingAs($otro)->getJson($ruta)->assertNotFound();
        $this->postJson($ruta.'/aplicar', [], $this->llave())->assertNotFound();
        $this->assertDatabaseHas('inventario_stock', ['variante_id' => $variante->id, 'stock_actual' => 10]);

        $rol->permisos()->attach(Permiso::firstOrCreate(
            ['nombre' => 'sucursales.todas'],
            ['modulo' => 'sucursales', 'accion' => 'todas'],
        ));
        $this->getJson($ruta)->assertOk();
        $this->postJson($ruta.'/aplicar', [], $this->llave())->assertOk()->assertJsonPath('data.estado', 'aplicado');
        $this->assertDatabaseHas('inventario_stock', ['variante_id' => $variante->id, 'stock_actual' => 8]);
    }

    public function test_una_venta_fefo_puede_agotar_el_lote_y_revierte_todo_el_conteo(): void
    {
        $this->travelTo(now()->setDate(2026, 12, 7)->setTime(12, 0));
        $datos = $this->negocio04b(stockInicial: 0);
        $datos['producto']->update(['maneja_lotes' => true]);
        $usuario = $datos['usuario'];
        $variante = $datos['variante'];
        $rol = Rol::factory()->for($datos['tenant'])->create();
        foreach (['contar', 'aplicar_conteo'] as $accion) {
            $rol->permisos()->attach(Permiso::firstOrCreate(
                ['nombre' => 'inventario.'.$accion],
                ['modulo' => 'inventario', 'accion' => $accion],
            ));
        }
        $usuario->roles()->attach($rol);
        app(RegistrarCompra::class)->ejecutar(new CompraDto(
            $datos['proveedor']->id,
            null,
            [
                new LineaCompraDto($variante->id, 5, 10, new DatosLote('PRIMERO', '2026-12-10', 'dia')),
                new LineaCompraDto($variante->id, 6, 10, new DatosLote('SEGUNDO', '2026-12-11', 'dia')),
            ],
        ), $usuario);
        $lotes = InventarioLote::query()->where('variante_id', $variante->id)->get()->keyBy('codigo');
        $conteo = ConteoInventario::factory()->create([
            'tenant_id' => $usuario->tenant_id, 'sucursal_id' => $usuario->sucursal_id, 'creado_por' => $usuario->id,
        ]);
        $ruta = "/api/v1/inventario/conteos/{$conteo->ulid}";
        $this->actingAs($usuario)->putJson($ruta.'/lineas', [
            'modo' => 'reemplazar',
            'lineas' => [
                ['variante_id' => $variante->id, 'contado' => 7, 'lote_id' => $lotes['SEGUNDO']->ulid],
                ['variante_id' => $variante->id, 'contado' => 1, 'lote_id' => $lotes['PRIMERO']->ulid],
            ],
        ])->assertOk();
        app(RegistrarVenta::class)->ejecutar(new CrearVentaDto(
            clienteId: $datos['cliente']->id,
            items: [new LineaVentaDto($variante->id, 3)],
            pagos: [new PagoDto($datos['metodo']->id, 300)],
            cuponCodigo: null, descuentoManual: 0, giftCardCodigo: null, notaCreditoId: null,
        ), $usuario, terminal: $datos['terminal']);
        $this->assertSame(2, $lotes['PRIMERO']->refresh()->cantidad);

        $this->postJson($ruta.'/aplicar', [], $this->llave())
            ->assertUnprocessable()->assertJsonPath('error_code', 'stock_insuficiente');
        $this->assertSame('borrador', $conteo->refresh()->estado);
        $this->assertSame(2, $lotes['PRIMERO']->refresh()->cantidad);
        $this->assertSame(6, $lotes['SEGUNDO']->refresh()->cantidad);
        $this->assertSame(8, $datos['stock']->refresh()->stock_actual);
        $this->assertDatabaseMissing('kardex', ['referencia_id' => $conteo->id, 'motivo' => 'conteo']);
    }

    private function llave(): array
    {
        return ['Idempotency-Key' => (string) Str::ulid()];
    }

    private function captura(int $variante, int $cantidad, string $modo = 'reemplazar', array $lote = []): array
    {
        return ['modo' => $modo, 'lineas' => [['variante_id' => $variante, 'contado' => $cantidad] + $lote]];
    }

    /** @param list<string> $acciones */
    private function prepararConteo(array $acciones, bool $lotes = false): array
    {
        $tenant = Tenant::factory()->create();
        $sucursal = Sucursal::factory()->for($tenant)->create();
        $usuario = Usuario::factory()->for($tenant)->for($sucursal)->create();
        $rol = Rol::factory()->for($tenant)->create();
        foreach ($acciones as $accion) {
            $rol->permisos()->attach(Permiso::firstOrCreate(
                ['nombre' => 'inventario.'.$accion],
                ['modulo' => 'inventario', 'accion' => $accion],
            ));
        }
        $usuario->roles()->attach($rol);
        $producto = Producto::factory()->for($tenant)->create(['maneja_lotes' => $lotes]);
        $variante = ProductoVariante::factory()->for($producto)->create();
        if (! $lotes) {
            InventarioStock::factory()->create([
                'sucursal_id' => $sucursal->id, 'variante_id' => $variante->id, 'stock_actual' => 10,
            ]);
        }
        $conteo = ConteoInventario::factory()->create([
            'tenant_id' => $tenant->id, 'sucursal_id' => $sucursal->id, 'creado_por' => $usuario->id,
        ]);

        return [$usuario, $conteo, $variante];
    }
}
