<?php

declare(strict_types=1);

namespace Tests\Feature\Inventario;

use App\Modules\Crm\Models\Cliente;
use App\Modules\Inventario\Models\Categoria;
use App\Modules\Inventario\Models\Departamento;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Sucursal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Precios\Models\ListaPrecio;
use App\Modules\Produccion\Models\Insumo;
use App\Modules\Produccion\Models\InsumoStock;
use App\Modules\Produccion\Models\Receta;
use App\Modules\Produccion\Models\RecetaIngrediente;
use App\Modules\UnidadesMedida\Models\UnidadMedida;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\Support\PreparaNegocio;
use Tests\TestCase;

final class MaestrosActivosAltasTest extends TestCase
{
    use PreparaNegocio;
    use RefreshDatabase;

    /** @return iterable<string, array{string, string, string}> */
    public static function altas(): iterable
    {
        $pares = [
            'productos' => ['categoria' => 'categoria_inactiva', 'departamento' => 'departamento_inactivo'],
            'insumos' => ['unidad' => 'unidad_medida_inactiva'],
            'recetas' => ['producto' => 'producto_inactivo', 'variante' => 'variante_inactiva', 'insumo' => 'insumo_inactivo', 'unidad' => 'unidad_medida_inactiva'],
            'transformaciones' => ['producto' => 'producto_inactivo', 'variante' => 'variante_inactiva', 'producto_destino' => 'producto_inactivo', 'variante_destino' => 'variante_inactiva'],
            'variantes' => ['producto' => 'producto_inactivo'],
            'presentaciones' => ['producto' => 'producto_inactivo', 'variante' => 'variante_inactiva'],
            'precios' => ['producto' => 'producto_inactivo', 'variante' => 'variante_inactiva', 'lista' => 'lista_precio_no_disponible'],
            'asignar' => ['cliente' => 'cliente_inactivo', 'lista' => 'lista_precio_no_disponible'],
            'usuarios' => ['sucursal' => 'sucursal_inactiva'],
            'terminales' => ['sucursal' => 'sucursal_inactiva'],
            'cotizaciones' => ['sucursal' => 'sucursal_inactiva'],
            'ordenes-produccion' => ['producto' => 'producto_inactivo', 'variante' => 'variante_inactiva', 'insumo' => 'insumo_inactivo', 'unidad' => 'unidad_medida_inactiva'],
        ];
        foreach ($pares as $ruta => $registros) {
            foreach ($registros as $registro => $codigo) {
                yield $ruta.' '.$registro => [$ruta, $registro, $codigo];
            }
        }
    }

    #[DataProvider('altas')]
    public function test_alta_rechaza_el_maestro_inactivo(string $ruta, string $registro, string $codigo): void
    {
        $actor = Usuario::factory()->create();
        $tenant = ['tenant_id' => $actor->tenant_id];
        $this->darPermisosA($actor, [
            'inventario.crear', 'inventario.editar', 'produccion.crear', 'produccion.transformar',
            'usuarios.crear', 'terminales.administrar', 'listas_precio.editar', 'cotizaciones.crear', 'sucursales.todas',
        ]);
        $this->actingAs($actor->refresh());

        $producto = Producto::factory()->create($tenant);
        $variante = ProductoVariante::factory()->create(['producto_id' => $producto->id]);
        $destino = Producto::factory()->create($tenant);
        $varianteDestino = ProductoVariante::factory()->create(['producto_id' => $destino->id]);
        InventarioStock::factory()->create(['sucursal_id' => $actor->sucursal_id, 'variante_id' => $variante->id, 'stock_actual' => 10]);
        $categoria = Categoria::factory()->create($tenant);
        $departamento = Departamento::factory()->create($tenant);
        $cliente = Cliente::factory()->create($tenant);
        $lista = ListaPrecio::factory()->create($tenant);
        $sucursal = Sucursal::factory()->create($tenant);
        $rol = Rol::factory()->create($tenant);
        $unidad = UnidadMedida::factory()->create($tenant);
        $insumo = Insumo::factory()->create($tenant + ['unidad_medida_id' => $unidad->id]);
        $receta = Receta::factory()->create($tenant + ['variante_id' => $variante->id]);
        RecetaIngrediente::factory()->create(['receta_id' => $receta->id, 'insumo_id' => $insumo->id, 'unidad_medida_id' => $unidad->id]);
        InsumoStock::factory()->create(['insumo_id' => $insumo->id, 'sucursal_id' => $actor->sucursal_id]);

        $url = match ($ruta) {
            'variantes' => 'productos/'.$producto->id.'/variantes',
            'presentaciones' => 'producto-variantes/'.$variante->id.'/presentaciones',
            'precios' => 'precios/listas/'.$lista->id.'/items',
            'asignar' => 'precios/listas/'.$lista->id.'/clientes',
            default => $ruta,
        };
        $datos = match ($ruta) {
            'productos' => ['nombre' => 'Alta', 'precio_compra' => 10, 'categoria_id' => $categoria->id, 'departamento_id' => $departamento->id],
            'insumos' => ['nombre' => 'Alta', 'unidad_medida_id' => $unidad->id],
            'recetas' => ['nombre' => 'Alta', 'variante_id' => $variante->id, 'ingredientes' => [['insumo_id' => $insumo->id, 'unidad_medida_id' => $unidad->id, 'cantidad' => 1]]],
            'transformaciones' => ['variante_origen_id' => $variante->id, 'variante_destino_id' => $varianteDestino->id, 'cantidad_origen' => 1, 'cantidad_destino' => 1],
            'variantes' => [],
            'presentaciones' => ['nombre' => 'Paquete', 'factor' => 2],
            'precios' => ['precio' => 50] + ($registro === 'variante' ? ['variante_id' => $variante->id] : ['producto_id' => $producto->id]),
            'asignar' => ['cliente_id' => $cliente->ulid],
            'usuarios' => ['nombre' => 'Alta', 'correo' => 'alta@example.test', 'password' => 'password-valida-123', 'sucursal_id' => $sucursal->id, 'roles' => [$rol->id]],
            'terminales' => ['nombre' => 'Alta', 'sucursal_id' => $sucursal->id],
            'cotizaciones' => ['sucursal_id' => $sucursal->id, 'items' => [['variante_id' => $variante->id, 'cantidad' => 1]]],
            'ordenes-produccion' => ['receta_id' => $receta->id, 'cantidad_programada' => 1],
        };
        $maestro = match ($registro) {
            'producto' => $producto,
            'variante' => $variante,
            'producto_destino' => $destino,
            'variante_destino' => $varianteDestino,
            'categoria' => $categoria,
            'departamento' => $departamento,
            'cliente' => $cliente,
            'lista' => $lista,
            'unidad' => $unidad,
            'insumo' => $insumo,
            'sucursal' => $sucursal,
        };
        $maestro->update(['activo' => false]);

        $this->postJson('/api/v1/'.$url, $datos)->assertUnprocessable()->assertJsonPath('error_code', $codigo);
    }

    public function test_el_selector_pagina_solo_insumos_activos_y_el_listado_conserva_inactivos(): void
    {
        $actor = Usuario::factory()->create();
        $this->darPermisosA($actor, ['produccion.ver']);
        $this->actingAs($actor->refresh());
        $activo = Insumo::factory()->create(['tenant_id' => $actor->tenant_id, 'activo' => true]);
        $inactivo = Insumo::factory()->create(['tenant_id' => $actor->tenant_id, 'activo' => false]);

        $this->getJson('/api/v1/insumos?filtro_activo=')->assertOk()
            ->assertJsonFragment(['id' => $inactivo->id, 'activo' => false]);
        $this->getJson('/api/v1/insumos?solo_activos=1&rows=1')->assertOk()
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $activo->id);
    }
}
