<?php

declare(strict_types=1);

namespace App\Aplicacion\Ventas;

use App\Aplicacion\Inventario\BloqueosLotes;
use App\Aplicacion\Inventario\RegistrarMovimiento;
use App\Aplicacion\Inventario\VariantesDeServicio;
use App\Aplicacion\Supervisor\Supervisor;
use App\Modules\CuentasCobrar\Models\CuentaCobrar;
use App\Modules\CuentasCobrar\Services\CuentasCobrarService;
use App\Modules\Inventario\Dtos\MovimientoInventarioDto;
use App\Modules\Nucleo\Dtos\OperacionSupervisorDto;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Scopes\TenantScopeViaRelacion;
use App\Modules\Nucleo\Support\AccionSupervisor;
use App\Modules\Tpv\Dtos\AnularVentaDto;
use App\Modules\Tpv\Exceptions\AnulacionRequiereDevolucionException;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Models\Venta;
use App\Modules\Tpv\Services\VentaService;
use Illuminate\Support\Facades\DB;

final class AnularVenta
{
    public function __construct(private readonly VentaService $ventaService, private readonly RegistrarMovimiento $movimiento, private readonly BloqueosLotes $bloqueosLotes) {}

    /** Reutiliza la transacción de quien la llama; orden de bloqueos: caja, venta, stocks. */
    public function ejecutar(AnularVentaDto $dto, Venta $venta, Usuario $usuario, ?OperacionSupervisorDto $autorizacion = null): Venta
    {
        $operacion = function () use ($dto, $venta, $usuario, $autorizacion): Venta {
            $caja = CajaSesion::query()->withoutGlobalScope(TenantScopeViaRelacion::class)->whereKey($venta->getAttribute('caja_sesion_id'))->lockForUpdate()->firstOrFail();
            if ($caja->getAttribute('estado') !== 'abierta') {
                throw new AnulacionRequiereDevolucionException((int) $caja->id);
            }
            $venta = Venta::query()->whereKey($venta->id)->lockForUpdate()->firstOrFail();
            if (($autorizacion->tokens ?? []) !== [] || $venta->getAttribute('estado') !== 'anulada') {
                Supervisor::consumir($autorizacion, AccionSupervisor::AnularVenta, (string) $venta->getAttribute('ulid'), (int) $venta->getAttribute('sucursal_id'));
            }
            if ((float) $venta->getAttribute('monto_credito') > 0) {
                $cuenta = CuentaCobrar::query()->where('venta_id', $venta->id)->lockForUpdate()->firstOrFail();
                app(CuentasCobrarService::class)->anularConCuenta($cuenta);
            }

            $variantes = array_values($venta->detalles->map(static fn ($detalle): int => (int) $detalle->getAttribute('variante_id'))->unique()->sort()->all());
            $salieron = $this->bloqueosLotes->variantesConSalida('ventas', $venta->id, (int) $venta->getAttribute('sucursal_id'));
            $servicios = VariantesDeServicio::de($variantes, (int) $venta->getAttribute('tenant_id'));
            $variantes = array_diff(array_intersect($variantes, $salieron), $servicios->modelKeys());
            $stocks = [];
            foreach ($variantes as $varianteId) {
                $stocks[$varianteId] = $this->movimiento->bloquearStock(new MovimientoInventarioDto($varianteId, (int) $venta->getAttribute('sucursal_id'), 'entrada', 1, 'ajuste', $usuario->id));
            }

            VariantesDeServicio::confirmar($servicios);
            $lotes = $this->bloqueosLotes->paraStocks($stocks, (int) $venta->getAttribute('tenant_id'));
            $salidas = $lotes->porVariante === [] ? [] : $this->bloqueosLotes->salidasDe('ventas', $venta->id, (int) $venta->getAttribute('sucursal_id'));

            return $this->ventaService->anularVentaConStocks($venta, $dto->motivo, $usuario, $stocks, $caja, $lotes, $salidas, $variantes);
        };

        return DB::transactionLevel() > 0 ? $operacion() : DB::transaction($operacion);
    }
}
