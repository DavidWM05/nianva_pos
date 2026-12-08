<?php

declare(strict_types=1);

namespace Tests\Feature\Tpv;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Nucleo\Models\Permiso;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Nucleo\Models\Tenant;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\PreparaArq04b;
use Tests\TestCase;

/**
 * D5 (D20-D22): una etiqueta de báscula es un EAN-13 con prefijo 20-29 (o el rango del negocio),
 * el PLU, el valor (gramos o centavos) y el dígito verificador. GET /ventas/codigo la interpreta
 * solo si el código no existe tal cual.
 */
class CodigoPesoVariableTest extends TestCase
{
    use PreparaArq04b;
    use RefreshDatabase;

    /** @return array<string, mixed> */
    private function negocio(string $valor = 'peso', int $digitosPlu = 5, string $precio = '100.00'): array
    {
        $d = $this->negocio04b(stockInicial: 20);
        $rol = Rol::factory()->create(['tenant_id' => $d['tenant']->id]);
        $rol->permisos()->attach(Permiso::factory()->create(['nombre' => 'ventas.crear', 'modulo' => 'ventas', 'accion' => 'crear']));
        $d['usuario']->roles()->attach($rol);
        $this->actingAs($d['usuario']);
        $d['producto']->update(['precio_venta' => $precio]);
        $d['variante']->update(['plu' => '123']);
        ConfiguracionTenant::sinTenant()->where('tenant_id', $d['tenant']->id)->update([
            'peso_variable_activo' => true,
            'peso_variable_digitos_plu' => $digitosPlu,
            'peso_variable_valor' => $valor,
        ]);

        return $d;
    }

    /** Completa 12 dígitos con su dígito verificador EAN-13. */
    private static function ean(string $doce): string
    {
        $suma = 0;
        foreach (str_split($doce) as $i => $digito) {
            $suma += (int) $digito * ($i % 2 === 0 ? 1 : 3);
        }

        return $doce.((10 - $suma % 10) % 10);
    }

    public function test_peso_en_gramos_da_la_cantidad_exacta(): void
    {
        $d = $this->negocio();

        // 21 · PLU 00123 · 01250 g · verificador
        $this->getJson('/api/v1/ventas/codigo?codigo='.self::ean('210012301250'))
            ->assertOk()
            ->assertJsonPath('data.variante_id', $d['variante']->id)
            ->assertJsonPath('data.cantidad', '1.250')
            ->assertJsonPath('data.factor', '1.000')
            ->assertJsonPath('data.stock_actual', '20.000');
    }

    public function test_plu_de_cuatro_digitos_deja_seis_para_el_valor(): void
    {
        $d = $this->negocio(digitosPlu: 4);

        // 20 · PLU 0123 · 012345 g = 12.345 kg
        $this->getJson('/api/v1/ventas/codigo?codigo='.self::ean('200123012345'))
            ->assertOk()
            ->assertJsonPath('data.variante_id', $d['variante']->id)
            ->assertJsonPath('data.cantidad', '12.345');
    }

    public function test_importe_divide_entre_el_precio_y_redondea_a_tres_decimales(): void
    {
        $d = $this->negocio(valor: 'importe', precio: '89.90');

        // 150.00 / 89.90 = 1.66852… → 1.669 (mitad hacia arriba). 1.669 × 89.90 = 150.04: la venta
        // cobra 4 centavos más que la etiqueta (hasta 0.0005 × precio por kg).
        $this->getJson('/api/v1/ventas/codigo?codigo='.self::ean('220012315000'))
            ->assertOk()
            ->assertJsonPath('data.variante_id', $d['variante']->id)
            ->assertJsonPath('data.cantidad', '1.669');
    }

    public function test_importe_redondea_la_mitad_hacia_arriba(): void
    {
        $this->negocio(valor: 'importe', precio: '100.00');

        // 123.45 / 100 = 1.2345 → 1.235
        $this->getJson('/api/v1/ventas/codigo?codigo='.self::ean('220012312345'))
            ->assertOk()
            ->assertJsonPath('data.cantidad', '1.235');
    }

    public function test_un_codigo_normal_no_trae_cantidad(): void
    {
        $d = $this->negocio();

        $this->getJson('/api/v1/ventas/codigo?codigo='.$d['variante']->codigo_barras)
            ->assertOk()
            ->assertJsonMissingPath('data.cantidad');
    }

    public function test_el_codigo_exacto_gana_aunque_parezca_etiqueta(): void
    {
        $d = $this->negocio();
        $codigo = self::ean('210012301250');
        $otro = ProductoVariante::factory()->create(['producto_id' => $d['producto']->id, 'codigo_barras' => $codigo]);

        $this->getJson('/api/v1/ventas/codigo?codigo='.$codigo)
            ->assertOk()
            ->assertJsonPath('data.variante_id', $otro->id)
            ->assertJsonMissingPath('data.cantidad');
    }

    public function test_prefijo_fuera_del_rango_no_es_etiqueta(): void
    {
        $d = $this->negocio();
        ConfiguracionTenant::sinTenant()->where('tenant_id', $d['tenant']->id)->update(['peso_variable_prefijo_desde' => 20, 'peso_variable_prefijo_hasta' => 22]);

        $this->getJson('/api/v1/ventas/codigo?codigo='.self::ean('250012301250'))->assertNotFound();
        $this->getJson('/api/v1/ventas/codigo?codigo='.self::ean('220012301250'))->assertOk()->assertJsonPath('data.cantidad', '1.250');
    }

    public function test_apagado_no_interpreta_etiquetas(): void
    {
        $d = $this->negocio();
        ConfiguracionTenant::sinTenant()->where('tenant_id', $d['tenant']->id)->update(['peso_variable_activo' => false]);

        $this->getJson('/api/v1/ventas/codigo?codigo='.self::ean('210012301250'))->assertNotFound();
    }

    public function test_digito_verificador_invalido_se_rechaza_sin_ofrecer_alta(): void
    {
        $this->negocio();
        $valido = self::ean('210012301250');
        $invalido = substr($valido, 0, 12).(((int) substr($valido, 12)) + 1) % 10;

        $this->getJson('/api/v1/ventas/codigo?codigo='.$invalido)
            ->assertUnprocessable()
            ->assertJsonPath('error_code', 'etiqueta_bascula_invalida')
            ->assertJsonPath('motivo', 'digito_verificador');
    }

    public function test_plu_inexistente_o_inactivo_se_rechaza(): void
    {
        $d = $this->negocio();

        $this->getJson('/api/v1/ventas/codigo?codigo='.self::ean('210099901250'))
            ->assertUnprocessable()
            ->assertJsonPath('error_code', 'etiqueta_bascula_invalida')
            ->assertJsonPath('motivo', 'plu');

        $d['variante']->update(['activo' => false]);
        $this->getJson('/api/v1/ventas/codigo?codigo='.self::ean('210012301250'))
            ->assertUnprocessable()
            ->assertJsonPath('motivo', 'plu');
    }

    public function test_el_plu_de_otro_tenant_no_se_resuelve(): void
    {
        $this->negocio();
        $ajeno = Tenant::factory()->create();
        $producto = Producto::factory()->create(['tenant_id' => $ajeno->id]);
        ProductoVariante::factory()->create(['producto_id' => $producto->id, 'plu' => '777']);

        $this->getJson('/api/v1/ventas/codigo?codigo='.self::ean('210077701250'))
            ->assertUnprocessable()
            ->assertJsonPath('motivo', 'plu');
    }

    public function test_el_plu_es_unico_por_tenant_y_sin_ceros_a_la_izquierda(): void
    {
        $d = $this->negocio();
        $rol = Rol::factory()->create(['tenant_id' => $d['tenant']->id]);
        $rol->permisos()->attach(Permiso::factory()->create(['nombre' => 'inventario.editar', 'modulo' => 'inventario', 'accion' => 'editar']));
        $d['usuario']->roles()->attach($rol);
        $otra = ProductoVariante::factory()->create(['producto_id' => $d['producto']->id]);
        $ruta = '/api/v1/producto-variantes/'.$otra->id;

        $this->putJson($ruta, ['plu' => '123'])->assertUnprocessable()->assertJsonValidationErrors('plu');
        $this->putJson($ruta, ['plu' => '0124'])->assertUnprocessable()->assertJsonValidationErrors('plu');
        $this->putJson($ruta, ['plu' => '123456'])->assertUnprocessable()->assertJsonValidationErrors('plu');
        $this->putJson($ruta, ['plu' => '124'])->assertOk()->assertJsonPath('data.plu', '124');
        $this->putJson($ruta, ['plu' => null])->assertOk()->assertJsonPath('data.plu', null);

        $ajeno = Tenant::factory()->create();
        ProductoVariante::factory()->create(['producto_id' => Producto::factory()->create(['tenant_id' => $ajeno->id])->id, 'plu' => '555']);
        $this->putJson($ruta, ['plu' => '555'])->assertOk();
    }

    public function test_la_configuracion_guarda_y_valida_el_peso_variable(): void
    {
        $d = $this->negocio();
        $rol = Rol::factory()->create(['tenant_id' => $d['tenant']->id]);
        $rol->permisos()->attach(Permiso::factory()->create(['nombre' => 'configuracion.editar', 'modulo' => 'configuracion', 'accion' => 'editar']));
        $d['usuario']->roles()->attach($rol);
        $base = ['moneda' => 'MXN', 'mostrar_rfc' => true, 'mostrar_telefono' => true, 'mostrar_correo' => true, 'backup_auto' => false, 'backup_frecuencia' => 'diario', 'codigo_barras_automatico' => false];

        $this->putJson('/api/v1/configuracion', [...$base, 'peso_variable_activo' => true, 'peso_variable_prefijo_desde' => 23, 'peso_variable_prefijo_hasta' => 24, 'peso_variable_digitos_plu' => 4, 'peso_variable_valor' => 'importe'])
            ->assertOk()
            ->assertJsonPath('data.peso_variable_activo', true)
            ->assertJsonPath('data.peso_variable_prefijo_desde', 23)
            ->assertJsonPath('data.peso_variable_prefijo_hasta', 24)
            ->assertJsonPath('data.peso_variable_digitos_plu', 4)
            ->assertJsonPath('data.peso_variable_valor', 'importe');

        $this->putJson('/api/v1/configuracion', [...$base, 'peso_variable_prefijo_desde' => 19])->assertUnprocessable()->assertJsonValidationErrors('peso_variable_prefijo_desde');
        $this->putJson('/api/v1/configuracion', [...$base, 'peso_variable_digitos_plu' => 6])->assertUnprocessable()->assertJsonValidationErrors('peso_variable_digitos_plu');
        $this->putJson('/api/v1/configuracion', [...$base, 'peso_variable_valor' => 'litros'])->assertUnprocessable()->assertJsonValidationErrors('peso_variable_valor');
        // El rango se compara contra lo guardado cuando solo llega un extremo.
        $this->putJson('/api/v1/configuracion', [...$base, 'peso_variable_prefijo_hasta' => 22])->assertUnprocessable()->assertJsonValidationErrors('peso_variable_prefijo_hasta');
    }

    public function test_por_defecto_esta_apagado_con_el_rango_20_29(): void
    {
        $tenant = Tenant::factory()->create();
        $configuracion = ConfiguracionTenant::sinTenant()->where('tenant_id', $tenant->id)->firstOrFail();

        $this->assertFalse($configuracion->peso_variable_activo);
        $this->assertSame([20, 29, 5, 'peso'], [$configuracion->peso_variable_prefijo_desde, $configuracion->peso_variable_prefijo_hasta, $configuracion->peso_variable_digitos_plu, $configuracion->peso_variable_valor]);
    }
}
