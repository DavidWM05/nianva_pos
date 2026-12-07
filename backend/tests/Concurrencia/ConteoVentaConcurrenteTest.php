<?php

declare(strict_types=1);

namespace Tests\Concurrencia;

use App\Aplicacion\Inventario\AplicarConteo;
use App\Aplicacion\Inventario\CapturarLineasConteo;
use App\Modules\Inventario\Dtos\CapturaConteo;
use App\Modules\Inventario\Dtos\LineaCapturada;
use App\Modules\Inventario\Models\ConteoInventario;
use App\Modules\Inventario\Models\Kardex;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\Group;
use Tests\Support\PreparaArq04b;
use Tests\TestCase;

#[Group('concurrencia')]
final class ConteoVentaConcurrenteTest extends TestCase
{
    use PreparaArq04b;

    public function test_conteo_y_venta_serializan_la_misma_existencia(): void
    {
        $this->assertSame('mysql', DB::connection()->getDriverName());
        $datos = $this->negocio04b(stockInicial: 10);
        $usuario = $datos['usuario'];
        $variante = $datos['variante'];
        $conteo = ConteoInventario::factory()->create([
            'tenant_id' => $datos['tenant']->id,
            'sucursal_id' => $datos['sucursal']->id,
            'creado_por' => $usuario->id,
        ]);
        $hijo = null;

        try {
            app(CapturarLineasConteo::class)->ejecutar($usuario, $conteo->ulid,
                new CapturaConteo(false, [new LineaCapturada($variante->id, 8)]));
            DB::beginTransaction();
            app(AplicarConteo::class)->ejecutar($usuario, $conteo->ulid);
            $hijo = ProcesosConcurrentes::iniciar('venta', [
                'tenant' => $datos['tenant']->id, 'usuario' => $usuario->id,
                'cliente' => $datos['cliente']->id, 'metodo' => $datos['metodo']->id,
                'variante' => $variante->id, 'terminal' => $datos['terminal']->id,
            ]);
            ProcesosConcurrentes::esperarBloqueo($hijo);
            DB::commit();

            $this->assertSame(0, $hijo->wait(), $hijo->getErrorOutput());
            $eventos = ProcesosConcurrentes::eventos($hijo);
            $this->assertSame('venta', end($eventos)['resultado']);
            $this->assertSame(7, $datos['stock']->refresh()->stock_actual);
            $this->assertFalse(Kardex::query()->where('variante_id', $variante->id)->where('stock_despues', '<', 0)->exists());
        } finally {
            if ($hijo !== null) {
                ProcesosConcurrentes::cerrar($hijo);
            }
            if (DB::transactionLevel() > 0) {
                DB::rollBack();
            }
            app(TenantContext::class)->set(null);
        }
    }
}
