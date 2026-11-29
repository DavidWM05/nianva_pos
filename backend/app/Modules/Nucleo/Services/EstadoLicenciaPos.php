<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Services;

use App\Modules\Nucleo\Models\LicenciaLocal;
use Carbon\CarbonImmutable;
use Illuminate\Contracts\Cache\LockProvider;
use Illuminate\Support\Facades\Cache;
use Psr\Clock\ClockInterface;

final class EstadoLicenciaPos
{
    public function __construct(
        private readonly TokenLicenciaPos $tokens,
        private readonly IdentidadLicencia $identidad,
        private readonly ClockInterface $reloj,
    ) {}

    public function licencia(int $tenantId): ?LicenciaLocal
    {
        return LicenciaLocal::sinTenant()->where('tenant_id', $tenantId)->first();
    }

    public function iniciarPrueba(int $tenantId): void
    {
        $licencia = $this->licencia($tenantId);
        if ($licencia?->tieneCredencial() || $licencia?->getAttribute('prueba_desde') !== null) {
            return;
        }

        $this->conBloqueo($tenantId, function () use ($tenantId): void {
            $instante = CarbonImmutable::instance($this->reloj->now())->utc();
            $licencia = LicenciaLocal::sinTenant()->firstOrCreate(['tenant_id' => $tenantId], [
                'tipo' => null,
                'fecha_inicio' => $instante->toDateString(),
                'prueba_desde' => $instante,
            ]);

            if (! $licencia->tieneCredencial() && $licencia->getAttribute('prueba_desde') === null) {
                $licencia->update(['prueba_desde' => $instante]);
            }
        });
    }

    /** @param \Closure(): LicenciaLocal $operacion */
    // F7-PRUEBA: el bloqueo también cubre el inicio de prueba, que no devuelve una licencia.
    /**
     * @template T
     *
     * @param  \Closure(): T  $operacion
     * @return T
     */
    public function conBloqueo(int $tenantId, \Closure $operacion): mixed
    {
        $timeout = (int) config('licencias.timeout_segundos', 10);

        $almacen = Cache::store('database')->getStore();
        if (! $almacen instanceof LockProvider) {
            throw new \LogicException('El almacenamiento de licencias requiere bloqueos compartidos.');
        }

        return $almacen->lock('licencia-pos:'.$tenantId, max(30, $timeout + 15))->block(5, $operacion);
    }

    /** @return array{tipo: string, fecha_expiracion: ?string, soporte_hasta: ?string, concesion: array{plan_codigo: string, features: list<string>, cuotas: array{terminales: int, sucursales: int}}|null}|null */
    public function verificar(LicenciaLocal $licencia): ?array
    {
        $token = $licencia->getAttribute('token_firmado');

        return is_string($token) && $token !== ''
            ? $this->tokens->verificar($token, $this->identidad->identificador())
            : null;
    }

    /** @return 'revocada'|'instancia_distinta'|'token_invalido'|'gracia_agotada'|null */
    // F7-PRUEBA: también devuelve prueba_vencida cuando se agota la prueba sin credencial.
    /** @return 'revocada'|'instancia_distinta'|'token_invalido'|'gracia_agotada'|'prueba_vencida'|null */
    // F7-CIERRE: el motivo también puede indicar un reloj atrasado en anual o demo.
    /** @return 'revocada'|'instancia_distinta'|'token_invalido'|'gracia_agotada'|'prueba_vencida'|'reloj_atrasado'|null */
    public function motivo(?LicenciaLocal $licencia): ?string
    {
        if ($licencia === null) {
            return null;
        }

        if ($licencia->getAttribute('estado') === 'revocada') {
            return 'revocada';
        }

        if ($licencia->getAttribute('rechazo_remoto') !== null) {
            return $licencia->getAttribute('rechazo_remoto') === 'instancia_distinta' ? 'instancia_distinta' : 'token_invalido';
        }

        $datos = $this->verificar($licencia);
        if ($datos === null) {
            if ($licencia->tieneCredencial()) {
                return 'token_invalido';
            }

            $hasta = $this->pruebaHasta($licencia);
            $ahora = $this->reloj->now();

            return $hasta !== null && ($ahora < $licencia->getAttribute('prueba_desde') || $ahora >= $hasta)
                ? 'prueba_vencida'
                : null;
        }

        if ($datos['tipo'] === 'pago_unico') {
            return null;
        }

        $ultima = $licencia->getAttribute('ultima_validacion')?->toImmutable();
        if (in_array($datos['tipo'], ['anual', 'demo'], true) && $ultima !== null
            && $this->reloj->now() < $ultima->subMinutes((int) config('licencias.tolerancia_reloj_minutos'))) {
            return 'reloj_atrasado';
        }

        return $this->agotada($licencia, $datos['fecha_expiracion']) ? 'gracia_agotada' : null;
    }

    /** @return array{estado: 'sin_licencia'|'activa'|'prueba'|'vencida'|'revocada', modo_operativo: 'operativa'|'solo_lectura', motivo: 'revocada'|'instancia_distinta'|'token_invalido'|'gracia_agotada'|null, gracia_hasta: string|null, soporte_hasta: string|null} */
    // F7-PRUEBA: se suma la fecha de corte y el motivo de vencimiento de prueba.
    /** @return array{estado: 'sin_licencia'|'activa'|'prueba'|'vencida'|'revocada', modo_operativo: 'operativa'|'solo_lectura', motivo: 'revocada'|'instancia_distinta'|'token_invalido'|'gracia_agotada'|'prueba_vencida'|null, gracia_hasta: string|null, soporte_hasta: string|null, prueba_hasta: string|null} */
    // F7-CIERRE: el motivo también puede indicar un reloj atrasado en anual o demo.
    /** @return array{estado: 'sin_licencia'|'activa'|'prueba'|'vencida'|'revocada', modo_operativo: 'operativa'|'solo_lectura', motivo: 'revocada'|'instancia_distinta'|'token_invalido'|'gracia_agotada'|'prueba_vencida'|'reloj_atrasado'|null, gracia_hasta: string|null, soporte_hasta: string|null, prueba_hasta: string|null} */
    public function paraSesion(int $tenantId): array
    {
        $licencia = $this->licencia($tenantId);
        $motivo = $this->motivo($licencia);
        $estado = match (true) {
            $licencia === null || ! $licencia->tieneCredencial() => 'sin_licencia',
            $motivo === 'revocada' => 'revocada',
            $motivo === 'gracia_agotada', $licencia->getAttribute('estado') === 'vencida' => 'vencida',
            $licencia->getAttribute('estado') === 'prueba' => 'prueba',
            default => 'activa',
        };

        return [
            'estado' => $estado,
            'modo_operativo' => $motivo === null ? 'operativa' : 'solo_lectura',
            'motivo' => $motivo,
            'gracia_hasta' => $licencia === null ? null : $this->graciaHasta($licencia)?->utc()->format('Y-m-d\TH:i:s\Z'),
            'soporte_hasta' => $licencia === null ? null : ($this->verificar($licencia)['soporte_hasta'] ?? null),
            'prueba_hasta' => $this->pruebaHasta($licencia)?->format('Y-m-d\TH:i:s\Z'),
        ];
    }

    private function pruebaHasta(?LicenciaLocal $licencia): ?CarbonImmutable
    {
        if ($licencia === null || $licencia->tieneCredencial() || config('licencias.permitir_concesion_local')) {
            return null;
        }

        return $licencia->getAttribute('prueba_desde')?->utc()->addDays((int) config('licencias.dias_prueba'));
    }

    public function agotada(LicenciaLocal $licencia, ?string $fecha): bool
    {
        $inicio = $this->inicioGracia($licencia, $fecha);

        return $inicio === null || $this->reloj->now() >= $this->finGracia($inicio);
    }

    public function enGracia(LicenciaLocal $licencia): bool
    {
        return $this->graciaHasta($licencia) !== null;
    }

    private function graciaHasta(LicenciaLocal $licencia): ?CarbonImmutable
    {
        $datos = $this->verificar($licencia);
        if ($datos === null || $datos['tipo'] === 'pago_unico' || $this->motivo($licencia) !== null) {
            return null;
        }

        $inicio = $this->inicioGracia($licencia, $datos['fecha_expiracion']);

        $vence = $datos['fecha_expiracion'];

        return $inicio !== null && ($licencia->getAttribute('estado') === 'vencida'
            || ($vence !== null && $this->reloj->now() >= CarbonImmutable::parse($vence, 'UTC')->startOfDay())
            || $this->reloj->now() >= $inicio->addDay()) ? $this->finGracia($inicio) : null;
    }

    private function finGracia(CarbonImmutable $inicio): CarbonImmutable
    {
        return $inicio->utc()->addDays(7);
    }

    private function inicioGracia(LicenciaLocal $licencia, ?string $fecha): ?CarbonImmutable
    {
        $confirmacion = $licencia->getAttribute('ultima_validacion')?->toImmutable()->utc();
        if ($confirmacion === null || $fecha === null) {
            return $confirmacion;
        }

        return $confirmacion->min(CarbonImmutable::parse($fecha, 'UTC')->startOfDay());
    }
}
