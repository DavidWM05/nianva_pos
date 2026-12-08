<?php

declare(strict_types=1);

namespace Tests\Concurrencia;

use App\Aplicacion\Caja\AbrirCaja;
use App\Aplicacion\Caja\RegistrarMovimientoEfectivo;
use App\Aplicacion\Ventas\RegistrarVenta;
use App\Modules\Nucleo\Database\Seeders\NucleoRolesPermisosSeeder;
use App\Modules\Nucleo\Models\Rol;
use App\Modules\Tpv\Dtos\AbrirCajaDto;
use App\Modules\Tpv\Dtos\CrearVentaDto;
use App\Modules\Tpv\Dtos\LineaVentaDto;
use App\Modules\Tpv\Dtos\PagoDto;
use App\Modules\Tpv\Dtos\RegistrarMovimientoEfectivoDto;
use App\Modules\Tpv\Models\CajaMovimiento;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Models\CajaSesionSaldo;
use Illuminate\Support\Facades\DB;
use PHPUnit\Framework\Attributes\Group;
use Tests\Support\PreparaArq04b;
use Tests\TestCase;

#[Group('concurrencia')]
final class RetiroVentaConcurrenteTest extends TestCase
{
    use PreparaArq04b;

    public function test_retiro_y_venta_simultaneos_conservan_el_saldo_del_libro(): void
    {
        $this->assertSame('mysql', DB::connection()->getDriverName());
        $this->seed(NucleoRolesPermisosSeeder::class);
        $d = $this->negocio04b(cajaAbierta: false);
        $d['usuario']->roles()->attach(Rol::query()->whereNull('tenant_id')->where('nombre', 'admin')->sole());
        $d['metodo']->update(['tipo' => 'efectivo']);
        $caja = app(AbrirCaja::class)->ejecutar(new AbrirCajaDto(50), $d['usuario'], $d['terminal']);

        config(['database.connections.retiro_bloqueador' => config('database.connections.'.DB::getDefaultConnection())]);
        $bloqueador = DB::connection('retiro_bloqueador');
        $procesos = [];
        try {
            $bloqueador->beginTransaction();
            $bloqueador->table('caja_sesiones')->where('id', $caja->id)->lockForUpdate()->first();
            $datos = [
                'tenant' => $d['tenant']->id, 'usuario' => $d['usuario']->id, 'cliente' => $d['cliente']->id,
                'metodo' => $d['metodo']->id, 'variante' => $d['variante']->id, 'terminal' => $d['terminal']->id,
            ];
            foreach (['retiro', 'venta'] as $operacion) {
                $procesos[$operacion] = ProcesosConcurrentes::iniciar($operacion, $datos);
            }
            foreach ($procesos as $proceso) {
                ProcesosConcurrentes::esperarBloqueo($proceso);
            }
            $bloqueador->commit();

            foreach ($procesos as $operacion => $proceso) {
                $proceso->wait();
                $this->assertSame(0, $proceso->getExitCode(), $proceso->getErrorOutput().$proceso->getOutput());
                $eventos = ProcesosConcurrentes::eventos($proceso);
                $this->assertSame($operacion, $eventos[array_key_last($eventos)]['resultado']);
            }
            $this->assertSame('120.00', $caja->fresh()->getAttribute('saldo_teorico'));
            $saldo = CajaSesionSaldo::query()->where('caja_sesion_id', $caja->id)->where('metodo_pago_id', $d['metodo']->id)->sole();
            $this->assertSame('120.00', $saldo->getAttribute('saldo_teorico'));
            $asientos = CajaMovimiento::query()->where('caja_sesion_id', $caja->id)->orderBy('id')->get();
            $this->assertCount(3, $asientos);
            $this->assertSame($asientos[1]->getAttribute('saldo_despues'), $asientos[2]->getAttribute('saldo_antes'));
        } finally {
            foreach ($procesos as $proceso) {
                ProcesosConcurrentes::cerrar($proceso);
            }
            if ($bloqueador->transactionLevel() > 0) {
                $bloqueador->rollBack();
            }
            DB::purge('retiro_bloqueador');
        }
    }

    public function test_anular_un_retiro_mientras_se_cobra_en_efectivo_conserva_ambas_proyecciones(): void
    {
        $this->assertSame('mysql', DB::connection()->getDriverName());
        $this->seed(NucleoRolesPermisosSeeder::class);
        $d = $this->negocio04b(cajaAbierta: false);
        $d['usuario']->roles()->attach(Rol::query()->whereNull('tenant_id')->where('nombre', 'admin')->sole());
        $d['metodo']->update(['tipo' => 'efectivo']);
        $caja = app(AbrirCaja::class)->ejecutar(new AbrirCajaDto(50), $d['usuario'], $d['terminal']);
        $retiro = app(RegistrarMovimientoEfectivo::class)->ejecutar(
            new RegistrarMovimientoEfectivoDto('retiro', '30.00', 'Retiro para anular'), $d['usuario'], $d['terminal']->id,
        );

        $proceso = null;
        try {
            DB::transaction(function () use ($caja, $retiro, $d, &$proceso): void {
                CajaSesion::query()->lockForUpdate()->findOrFail($caja->id);
                $proceso = ProcesosConcurrentes::iniciar('anular_retiro', [
                    'tenant' => $d['tenant']->id, 'usuario' => $d['usuario']->id, 'movimiento' => $retiro->ulid,
                ]);
                ProcesosConcurrentes::esperarBloqueo($proceso);
                app(RegistrarVenta::class)->ejecutar(new CrearVentaDto(
                    clienteId: $d['cliente']->id,
                    items: [new LineaVentaDto($d['variante']->id, 1)],
                    pagos: [new PagoDto($d['metodo']->id, 100.0)],
                    cuponCodigo: null,
                    descuentoManual: 0.0,
                    giftCardCodigo: null,
                    notaCreditoId: null,
                ), $d['usuario'], terminal: $d['terminal']);
            });
            $proceso->wait();
            $this->assertSame(0, $proceso->getExitCode(), $proceso->getErrorOutput().$proceso->getOutput());
            $this->assertSame('anulado', $retiro->fresh()->estado);
            $this->assertSame('150.00', $caja->fresh()->getAttribute('saldo_teorico'));
            $saldo = CajaSesionSaldo::query()->where('caja_sesion_id', $caja->id)->where('metodo_pago_id', $d['metodo']->id)->sole();
            $this->assertSame('150.00', $saldo->getAttribute('saldo_teorico'));
            $asientos = CajaMovimiento::query()->where('caja_sesion_id', $caja->id)->orderBy('id')->get();
            $this->assertCount(4, $asientos);
            $this->assertSame('120.00', $asientos[3]->getAttribute('saldo_antes'));
            $this->assertSame('150.00', $asientos[3]->getAttribute('saldo_despues'));
        } finally {
            if ($proceso !== null) {
                ProcesosConcurrentes::cerrar($proceso);
            }
        }
    }
}
