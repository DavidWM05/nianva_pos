<?php

declare(strict_types=1);

namespace Tests\Concurrencia;

use App\Aplicacion\Inventario\RegistrarCompra;
use App\Modules\Inventario\Dtos\CompraDto;
use App\Modules\Inventario\Dtos\DatosLote;
use App\Modules\Inventario\Dtos\LineaCompraDto;
use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\Kardex;
use App\Modules\Nucleo\Models\Terminal;
use App\Modules\Nucleo\Services\TenantContext;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Models\Venta;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\Group;
use Tests\Support\PreparaArq04b;
use Tests\TestCase;

#[Group('concurrencia')]
final class VentaLoteConcurrenteTest extends TestCase
{
    use PreparaArq04b;

    public function test_dos_ventas_de_la_ultima_unidad_vigente_solo_consumen_un_lote_una_vez(): void
    {
        $this->assertSame('mysql', DB::connection()->getDriverName());
        $datos = $this->negocio04b(stockInicial: 0);
        $datos['producto']->update(['maneja_lotes' => true]);
        app(RegistrarCompra::class)->ejecutar(new CompraDto(
            $datos['proveedor']->id, null,
            [new LineaCompraDto($datos['variante']->id, 1, 10, new DatosLote('ULTIMO', today()->addDays(2)->toDateString(), 'dia'))],
        ), $datos['usuario']);

        $segundaTerminal = Terminal::factory()->create(['sucursal_id' => $datos['sucursal']->id]);
        CajaSesion::factory()->create([
            'terminal_id' => $segundaTerminal->id,
            'sucursal_id' => $datos['sucursal']->id,
            'usuario_id' => $datos['usuario']->id,
            'estado' => 'abierta',
        ]);

        config(['database.connections.bloqueadorVentaLote' => config('database.connections.'.DB::getDefaultConnection())]);
        $bloqueador = DB::connection('bloqueadorVentaLote');
        $hijos = [];
        try {
            $bloqueador->beginTransaction();
            $bloqueador->table('inventario_stock')->where('id', $datos['stock']->id)->lockForUpdate()->first();
            foreach ([$datos['terminal']->id, $segundaTerminal->id] as $terminalId) {
                $hijos[] = ProcesosConcurrentes::iniciar('venta', [
                    'tenant' => $datos['tenant']->id, 'usuario' => $datos['usuario']->id,
                    'cliente' => $datos['cliente']->id, 'metodo' => $datos['metodo']->id,
                    'variante' => $datos['variante']->id, 'terminal' => $terminalId,
                ]);
            }
            foreach ($hijos as $hijo) {
                ProcesosConcurrentes::esperarBloqueo($hijo);
            }
            $bloqueador->commit();

            $resultados = [];
            foreach ($hijos as $hijo) {
                $hijo->wait();
                $this->assertSame(0, $hijo->getExitCode(), $hijo->getErrorOutput());
                $eventos = ProcesosConcurrentes::eventos($hijo);
                $resultados[] = $eventos[array_key_last($eventos)]['resultado'];
            }
            sort($resultados);
            $this->assertSame(['stock_insuficiente', 'venta'], $resultados);
            $lote = InventarioLote::query()->where('variante_id', $datos['variante']->id)->sole();
            $this->assertSame(0, $lote->getAttribute('cantidad'));
            $this->assertSame(0, $datos['stock']->refresh()->stock_actual);
            $this->assertSame(1, Venta::query()->where('tenant_id', $datos['tenant']->id)->count());
            $salida = Kardex::query()->where('variante_id', $datos['variante']->id)->where('tipo', 'salida')->sole();
            $this->assertSame($lote->getKey(), $salida->getAttribute('lote_id'));
            $this->assertSame(0, $salida->getAttribute('stock_despues'));
        } finally {
            foreach ($hijos as $hijo) {
                ProcesosConcurrentes::cerrar($hijo);
            }
            if ($bloqueador->transactionLevel() > 0) {
                $bloqueador->rollBack();
            }
            DB::purge('bloqueadorVentaLote');
            app(TenantContext::class)->set(null);
        }
    }
}
