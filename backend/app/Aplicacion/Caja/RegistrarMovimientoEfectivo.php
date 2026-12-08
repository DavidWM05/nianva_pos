<?php

declare(strict_types=1);

namespace App\Aplicacion\Caja;

use App\Aplicacion\Folios\Folios;
use App\Aplicacion\Supervisor\Supervisor;
use App\Modules\Nucleo\Dtos\OperacionSupervisorDto;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\AccionSupervisor;
use App\Modules\Nucleo\Support\Dinero;
use App\Modules\Nucleo\Support\MetodoEfectivo;
use App\Modules\Tpv\Dtos\RegistrarMovimientoEfectivoDto;
use App\Modules\Tpv\Exceptions\CajaSesionNoAbiertaException;
use App\Modules\Tpv\Models\MovimientoEfectivo;
use App\Modules\Tpv\Services\LibroCaja;
use Illuminate\Support\Facades\DB;

final class RegistrarMovimientoEfectivo
{
    public function __construct(private readonly LibroCaja $libro) {}

    public function ejecutar(RegistrarMovimientoEfectivoDto $dto, Usuario $usuario, ?int $terminalId, ?OperacionSupervisorDto $autorizacion = null): MovimientoEfectivo
    {
        $operacion = function () use ($dto, $usuario, $terminalId, $autorizacion): MovimientoEfectivo {
            $sucursal = (int) $usuario->getAttribute('sucursal_id');
            $tenant = (int) $usuario->getAttribute('tenant_id');
            $caja = CajaDeTerminal::bloquearAbiertaPorId($usuario, $terminalId) ?? throw new CajaSesionNoAbiertaException($sucursal);
            $supervisor = $usuario->tienePermiso('caja.retirar')
                ? null
                : Supervisor::consumir($autorizacion, AccionSupervisor::MovimientoEfectivo, sucursalId: $sucursal);

            $metodo = MetodoEfectivo::id();
            $importe = Dinero::desde($dto->monto);
            if ($dto->tipo === 'retiro') {
                ExigirEfectivoDisponible::ejecutar($this->libro, $caja, $metodo, $importe, $usuario->id);
                $importe = Dinero::desde('0')->restar($importe);
            }

            $movimiento = MovimientoEfectivo::query()->create([
                'tenant_id' => $tenant, 'caja_sesion_id' => $caja->id, 'usuario_id' => $usuario->id,
                'supervisor_id' => $supervisor, 'tipo' => $dto->tipo, 'monto' => $dto->monto,
                'motivo' => $dto->motivo, 'folio' => Folios::asignar($tenant, $sucursal, 'EF'), 'estado' => 'activo',
            ]);
            $this->libro->registrar($caja, $dto->tipo, $importe->aCadena(), 'movimientos_efectivo', $movimiento->id, $usuario->id, $metodo);

            return $movimiento;
        };

        return DB::transactionLevel() > 0 ? $operacion() : DB::transaction($operacion);
    }
}
