<?php

declare(strict_types=1);

namespace App\Aplicacion\Licencia;

use App\Modules\Auditoria\Models\Auditoria;
use App\Modules\Nucleo\Dtos\ActivarLicenciaDto;
use App\Modules\Nucleo\Exceptions\LicenciaActivacionFallidaException;
use App\Modules\Nucleo\Exceptions\LicenciaActivacionHttpException;
use App\Modules\Nucleo\Exceptions\LicenciaServidorNoDisponibleException;
use App\Modules\Nucleo\Models\LicenciaLocal;
use App\Modules\Nucleo\Models\Tenant;
use App\Modules\Nucleo\Services\LicenciaClienteService;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Support\Facades\Auth;

/**
 * Caso de uso de activacion desde la pantalla de licencia. El codigo llega en
 * un DTO marcado como sensible y no se escribe en auditoria, logs ni respuesta.
 * La fila de auditoria usa registro_id 0 cuando aun no existe licencia local,
 * porque el esquema no admite null y no hay una FK que resolver.
 */
final class ActivarLicencia
{
    public function __construct(
        private readonly LicenciaClienteService $licencias,
        private readonly TenantContext $tenantContext,
    ) {}

    public function ejecutar(ActivarLicenciaDto $datos): LicenciaLocal
    {
        $tenant = $this->tenantContext->get();
        abort_unless($tenant instanceof Tenant, 403);

        try {
            $licencia = $this->licencias->activar($tenant, $datos->codigo);
        } catch (LicenciaActivacionFallidaException $error) {
            $this->auditar($tenant, null, 'fallida', $error->motivo() ?? 'codigo_rechazado');

            if ($error->motivo() === 'sin_conexion') {
                throw new LicenciaServidorNoDisponibleException;
            }

            throw new LicenciaActivacionHttpException($error->motivo() ?? 'codigo_rechazado');
        }

        $this->auditar($tenant, $licencia, 'exitosa', null);

        return $licencia;
    }

    private function auditar(Tenant $tenant, ?LicenciaLocal $licencia, string $resultado, ?string $motivo): void
    {
        $licenciaId = $licencia === null ? null : $licencia->id;
        $registroId = $licenciaId === null ? 0 : $licenciaId;
        Auditoria::query()->create([
            'tenant_id' => $tenant->id,
            'tabla_afectada' => 'licencia_local',
            'registro_id' => $registroId,
            'accion' => 'update',
            'usuario_id' => Auth::id(),
            'cambios' => [
                'intento' => 'activacion',
                'resultado' => $resultado,
                'motivo' => $motivo,
                'licencia_id' => $licenciaId,
            ],
            'ip' => request()->ip(),
            'user_agent' => substr((string) request()->userAgent(), 0, 255),
        ]);
    }
}
