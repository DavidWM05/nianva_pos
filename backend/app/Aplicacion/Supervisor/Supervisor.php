<?php

declare(strict_types=1);

namespace App\Aplicacion\Supervisor;

use App\Modules\Apartados\Models\Apartado;
use App\Modules\Auditoria\Models\Auditoria;
use App\Modules\Nucleo\Dtos\AutorizarSupervisorDto;
use App\Modules\Nucleo\Dtos\ListarSupervisoresDto;
use App\Modules\Nucleo\Dtos\OperacionSupervisorDto;
use App\Modules\Nucleo\Exceptions\SupervisorIntentosAgotadosException;
use App\Modules\Nucleo\Exceptions\SupervisorInvalidoException;
use App\Modules\Nucleo\Exceptions\SupervisorRequeridoException;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\AccionSupervisor;
use App\Modules\Tpv\Models\CajaConsolidado;
use App\Modules\Tpv\Models\CajaSesion;
use App\Modules\Tpv\Models\Venta;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use LogicException;

final class Supervisor
{
    /** @return Collection<int, Usuario> */
    public function disponibles(Usuario $usuario, ListarSupervisoresDto $dto): Collection
    {
        $tenantId = $usuario->getAttribute('tenant_id');
        abort_if($tenantId === null, 403);
        $sucursalId = $this->sucursalDeOperacion($usuario, $dto->accion, $dto->recurso);
        abort_if($sucursalId === 0, 403);
        abort_unless((int) $usuario->getAttribute('sucursal_id') === $sucursalId || $usuario->tienePermiso('sucursales.todas'), 404);

        return $this->elegibles((int) $tenantId, $sucursalId, $dto->accion)
            ->orderBy('nombre')
            ->orderBy('apellido')
            ->orderBy('id')
            ->get();
    }

    /** @return Builder<Usuario> */
    private function elegibles(int $tenantId, int $sucursalId, AccionSupervisor $accion): Builder
    {
        return Usuario::query()
            ->where('tenant_id', $tenantId)
            ->where('activo', true)
            ->whereNotNull('pin_caja_hash')
            ->whereHas('roles.permisos', fn (Builder $query) => $query->where('nombre', 'supervisor.autorizar'))
            ->whereHas('roles.permisos', fn (Builder $query) => $query->where('nombre', $accion->permiso()))
            ->where(fn (Builder $query) => $query->where('sucursal_id', $sucursalId)
                ->orWhereHas('roles.permisos', fn (Builder $permisos) => $permisos->where('nombre', 'sucursales.todas')));
    }

    /** @return array{token: string, vence_en: string} */
    public function emitir(Usuario $usuario, AutorizarSupervisorDto $dto, ?string $sesionHash): array
    {
        $tenantId = $usuario->getAttribute('tenant_id');
        abort_if($tenantId === null, 403);
        $sucursalId = $this->sucursalDeOperacion($usuario, $dto->accion, $dto->recurso);
        abort_if($sucursalId === 0, 403);
        $llave = 'seg05:intentos:'.$usuario->id;

        return Cache::lock($llave.':mutex', 10)->block(3, function () use ($usuario, $dto, $sesionHash, $tenantId, $sucursalId, $llave): array {
            if (RateLimiter::tooManyAttempts($llave, 5)) {
                $this->auditar($usuario, $dto->accion, 'limitada');
                throw new SupervisorIntentosAgotadosException;
            }

            $supervisor = $this->elegibles((int) $tenantId, $sucursalId, $dto->accion)->find($dto->supervisorId);
            $pinHash = $supervisor?->getAttribute('pin_caja_hash');

            if ($supervisor === null || ! is_string($pinHash) || ! Hash::check($dto->pin, $pinHash)) {
                RateLimiter::hit($llave, 600);
                $this->auditar($usuario, $dto->accion, 'rechazada');
                throw new SupervisorInvalidoException;
            }

            return DB::transaction(function () use ($usuario, $supervisor, $tenantId, $sucursalId, $sesionHash, $dto): array {
                $token = bin2hex(random_bytes(32));
                $vence = now()->addMinutes(2);
                DB::table('autorizaciones_supervisor')->insert([
                    'tenant_id' => $tenantId,
                    'sucursal_id' => $sucursalId,
                    'solicitante_id' => $usuario->id,
                    'supervisor_id' => $supervisor->id,
                    'token_hash' => hash('sha256', $token),
                    'accion' => $dto->accion->value,
                    'recurso' => $dto->recurso,
                    'huella' => $dto->huella,
                    'sesion_hash' => $sesionHash,
                    'vence_en' => $vence,
                ]);
                $this->auditar($usuario, $dto->accion, 'concedida', $supervisor->id);

                return ['token' => $token, 'vence_en' => $vence->toAtomString()];
            });
        });
    }

    public static function consumir(?OperacionSupervisorDto $operacion, AccionSupervisor $accion, ?string $recurso = null, ?int $sucursalId = null, ?string $motivo = null): int
    {
        if ($operacion === null || $operacion->tokens === []) {
            throw new SupervisorRequeridoException(accion: $accion, motivo: $motivo);
        }

        if (DB::transactionLevel() === 0) {
            throw new LogicException('La autorización se consume en la transacción de la operación.');
        }

        $usuario = $operacion->usuario;
        $hashes = array_map(static fn (string $token): string => hash('sha256', $token), $operacion->tokens);
        $tabla = DB::table('autorizaciones_supervisor')
            ->where('tenant_id', $usuario->getAttribute('tenant_id'));
        $filas = (clone $tabla)->whereIn('token_hash', $hashes)->orderBy('token_hash')->lockForUpdate()->get();
        if ($filas->count() !== count($hashes) || $filas->pluck('accion')->unique()->count() !== $filas->count()) {
            throw new SupervisorInvalidoException;
        }

        foreach ($filas as $autorizacion) {
            if ((int) $autorizacion->solicitante_id !== $usuario->id
                || (int) $autorizacion->sucursal_id !== ($sucursalId ?? (int) $usuario->getAttribute('sucursal_id'))
                || $autorizacion->recurso !== ($recurso === null ? null : strtolower($recurso))
                || ! hash_equals($autorizacion->huella, $operacion->huella)
                || $autorizacion->sesion_hash !== $operacion->sesionHash) {
                throw new SupervisorInvalidoException;
            }
        }

        $fila = $filas->firstWhere('accion', $accion->value);
        if ($fila === null) {
            if (count($hashes) === 1 && $accion !== AccionSupervisor::CreditoExcedido) {
                throw new SupervisorInvalidoException;
            }

            throw new SupervisorRequeridoException(accion: $accion, motivo: $motivo);
        }

        if ($fila->consumida_en !== null || $fila->vence_en <= now()->toDateTimeString()) {
            throw new SupervisorInvalidoException;
        }

        $tabla->where('token_hash', $fila->token_hash)->update(['consumida_en' => now()]);

        return (int) $fila->supervisor_id;
    }

    private function sucursalDeOperacion(Usuario $usuario, AccionSupervisor $accion, ?string $recurso): int
    {
        $consulta = match ($accion) {
            AccionSupervisor::AnularVenta, AccionSupervisor::Reembolsar => Venta::query(),
            AccionSupervisor::CancelarApartado => Apartado::query(),
            AccionSupervisor::CerrarCaja, AccionSupervisor::CerrarCajaRemota => CajaSesion::query(),
            AccionSupervisor::AbrirCajaTardia => CajaConsolidado::query()->whereNull('original_id'),
            AccionSupervisor::DescuentoVenta, AccionSupervisor::CreditoExcedido, AccionSupervisor::MovimientoEfectivo => null,
        };
        $documento = $consulta?->where('ulid', $recurso)->firstOrFail();

        return (int) ($accion === AccionSupervisor::Reembolsar
            ? $usuario->getAttribute('sucursal_id')
            : ($documento?->getAttribute('sucursal_id') ?? $usuario->getAttribute('sucursal_id')));
    }

    private function auditar(Usuario $usuario, AccionSupervisor $accion, string $resultado, ?int $supervisorId = null): void
    {
        Auditoria::query()->create([
            'tenant_id' => $usuario->getAttribute('tenant_id'),
            'tabla_afectada' => 'autorizaciones_supervisor',
            'registro_id' => $usuario->id,
            'accion' => 'update',
            'usuario_id' => $usuario->id,
            'cambios' => ['accion' => $accion->value, 'resultado' => $resultado, 'supervisor_id' => $supervisorId],
        ]);
    }
}
