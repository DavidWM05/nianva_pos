<?php

declare(strict_types=1);

namespace App\Aplicacion\Gastos;

use App\Aplicacion\Caja\CajaDeTerminal;
use App\Aplicacion\Caja\ExigirEfectivoDisponible;
use App\Modules\Gastos\Dtos\CrearGastoDto;
use App\Modules\Gastos\Models\Gasto;
use App\Modules\Gastos\Models\GastoCategoria;
use App\Modules\Gastos\Services\GastoService;
use App\Modules\Nucleo\Models\Terminal;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\Dinero;
use App\Modules\Nucleo\Support\MetodoEfectivo;
use App\Modules\Tpv\Services\LibroCaja;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

final class RegistrarGasto
{
    public function __construct(private readonly GastoService $service, private readonly LibroCaja $libroCaja) {}

    /** Usa la caja del contexto y participa de la transacción de la Action llamadora. */
    public function ejecutar(CrearGastoDto $dto, Usuario $usuario, ?Terminal $terminal = null): Gasto
    {
        $operacion = function () use ($dto, $usuario, $terminal): Gasto {
            $sucursalId = (int) $usuario->getAttribute('sucursal_id');
            $caja = CajaDeTerminal::bloquearAbierta($usuario, $terminal);

            if ($caja !== null && $dto->monto > 0) {
                ExigirEfectivoDisponible::ejecutar($this->libroCaja, $caja, MetodoEfectivo::id(), Dinero::desde((string) $dto->monto), $usuario->id);
            }

            $tenant = (int) $usuario->getAttribute('tenant_id');
            $categoria = $caja !== null && $dto->categoriaId !== null ? $this->categoriaActiva($tenant, $dto->categoriaId) : null;
            try {
                $gasto = $this->service->registrarGastoConCaja($caja, $sucursalId, $usuario->id, $dto->descripcion, $dto->monto, $categoria);
            } catch (UniqueConstraintViolationException $error) {
                if ($categoria !== null) {
                    throw $error;
                }
                // Otra caja pudo crear «Otros» después de la foto MySQL. La lectura bloqueante ve la fila confirmada.
                $otros = GastoCategoria::sinTenant()->where('tenant_id', $tenant)->where('nombre', 'Otros')->lockForUpdate()->first();
                if ($otros === null) {
                    throw $error;
                }
                $gasto = $this->service->registrarGastoConCaja($caja, $sucursalId, $usuario->id, $dto->descripcion, $dto->monto, $otros->id);
            }

            // DAT-04: el gasto sale de la caja en su libro. La orquestación vive aquí porque Gastos
            // solo puede usar modelos y excepciones de Tpv, nunca sus servicios.
            if ($caja !== null) {
                $this->libroCaja->registrar($caja, 'gasto', Dinero::desde('0')->restar(Dinero::desde((string) $gasto->getAttribute('monto')))->aCadena(), 'gastos', (int) $gasto->getKey(), (int) $usuario->id, MetodoEfectivo::id());
            }

            return $gasto;
        };

        return DB::transactionLevel() > 0 ? $operacion() : DB::transaction($operacion);
    }

    private function categoriaActiva(int $tenant, int $categoriaId): int
    {
        $categoria = GastoCategoria::sinTenant()->where('tenant_id', $tenant)
            ->where('activo', true)->lockForUpdate()->find($categoriaId);
        if ($categoria === null) {
            throw ValidationException::withMessages(['categoria_id' => 'Selecciona una categoría activa del negocio.']);
        }

        return $categoria->id;
    }
}
