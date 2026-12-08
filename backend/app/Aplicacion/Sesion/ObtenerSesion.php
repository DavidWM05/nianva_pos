<?php

declare(strict_types=1);

namespace App\Aplicacion\Sesion;

use App\Aplicacion\Planes\CuotasPlan;
use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Configuracion\Services\ConfiguracionTpvEfectiva;
use App\Modules\Configuracion\Support\PerfilesGiro;
use App\Modules\Nucleo\Dtos\SesionDto;
use App\Modules\Nucleo\Http\Middleware\ModuloActivo;
use App\Modules\Nucleo\Models\ConfiguracionSeguridad;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Services\EstadoLicenciaPos;
use App\Modules\Nucleo\Services\Planes;
use App\Modules\Nucleo\Support\Paleta;
use Illuminate\Contracts\Session\Session;

/**
 * Caso de uso de lectura de GET /sesion (API-09): todo lo que el frontend necesita para
 * armar el menu, los guards y los formatos, en una sola respuesta. Cruza Nucleo con
 * Configuracion (ARQ-03). Solo lectura: no abre transaccion.
 * F7-PRUEBA: un GET puede iniciar la prueba antes de construir la respuesta.
 *
 * - terminal: seleccionada para esta sesión y limitada a la sucursal del usuario (SEG-12).
 * - perfil_giro: resume el perfil elegido por el tenant. Queda en null hasta que elige uno.
 * - modulos_activos: los mismos que aplica el middleware `modulo:` (ModuloActivo::activos).
 * - locale: el tenant no lo guarda; se deriva del pais (MX -> es-MX).
 */
class ObtenerSesion
{
    private const MONEDA_POR_DEFECTO = '$';

    private const ZONA_HORARIA_POR_DEFECTO = 'America/Mexico_City';

    public function __construct(
        private readonly TerminalDeSesion $terminalDeSesion,
        private readonly Planes $planes,
        private readonly CuotasPlan $cuotas,
        private readonly EstadoLicenciaPos $estadoLicencia,
        private readonly ConfiguracionTpvEfectiva $configuracionTpv,
    ) {}

    public function ejecutar(Usuario $usuario, ?Session $sesion = null, bool $iniciarPrueba = false): SesionDto
    {
        $usuario->loadMissing(['roles', 'sucursal', 'tenant']);
        $configuracion = ConfiguracionTenant::actual();
        $sucursal = $usuario->sucursal;
        $terminal = $this->terminalDeSesion->actual($usuario, $sesion);

        $tenantId = $usuario->tenant?->id;
        if ($tenantId !== null && $iniciarPrueba && ! config('licencias.permitir_concesion_local')) {
            $this->estadoLicencia->iniciarPrueba($tenantId);
        }

        $claveGiro = $configuracion?->perfil_giro;
        $perfil = $tenantId === null || $claveGiro === null ? null : PerfilesGiro::buscar($claveGiro);

        return new SesionDto(
            usuario: $usuario,
            minutosInactividad: ConfiguracionSeguridad::minutosInactividadDe($tenantId),
            tpv: $tenantId === null ? null : $this->configuracionTpv->paraSesion($tenantId, $terminal?->id),
            terminal: $terminal === null ? null : ['id' => $terminal->id, 'nombre' => $terminal->nombre, 'sucursal_id' => $terminal->sucursal_id],
            sucursal: $sucursal === null ? null : ['id' => $sucursal->id, 'nombre' => $sucursal->nombre],
            permisos: $usuario->nombresPermisos(),
            modulosActivos: ModuloActivo::activos(),
            plan: $tenantId === null ? null : $this->planes->deTenant($tenantId)->paraSesion(),
            limites: $tenantId === null ? null : $this->cuotas->estado($tenantId),
            licencia: $tenantId === null ? null : $this->estadoLicencia->paraSesion($tenantId),
            perfilGiro: $perfil === null ? null : ['clave' => $perfil['clave'], 'nombre' => $perfil['nombre']],
            paleta: $tenantId === null ? Paleta::Nianva : ($configuracion->paleta ?? Paleta::Nianva),
            regional: [
                'locale' => 'es-'.strtoupper($usuario->tenant->pais ?? 'MX'),
                'moneda' => $configuracion->moneda ?? self::MONEDA_POR_DEFECTO,
                'zona_horaria' => $configuracion->zona_horaria ?? self::ZONA_HORARIA_POR_DEFECTO,
            ],
        );
    }
}
