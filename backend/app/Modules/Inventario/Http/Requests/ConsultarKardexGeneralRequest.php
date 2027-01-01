<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Inventario\Dtos\ConsultarKardexGeneralDto;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\ReglasTenant;
use App\Modules\Nucleo\Support\SucursalOperacion;
use Carbon\CarbonImmutable;
use DateTimeImmutable;
use DateTimeZone;
use Illuminate\Validation\ValidationException;

final class ConsultarKardexGeneralRequest extends SolicitudNegocio
{
    /** @return array<string, list<mixed>> */
    public function rules(): array
    {
        return ['page' => ['sometimes', 'integer', 'min:1'], 'rows' => ['sometimes', 'integer', 'between:1,100'], 'sucursal_id' => ['nullable', 'integer', ReglasTenant::existe('sucursales', $this->tenantId())], 'desde' => ['nullable', 'date'], 'hasta' => ['nullable', 'date', 'after_or_equal:desde'], 'filtro_tipo' => ['nullable', 'in:entrada,salida'], 'filtro_variante' => ['nullable', 'integer'], 'filtro_usuario' => ['nullable', 'integer', ReglasTenant::existe('usuarios', $this->tenantId())], 'q' => ['nullable', 'string', 'max:100']];
    }

    public function toDto(): ConsultarKardexGeneralDto
    {
        $u = $this->user();
        abort_unless($u instanceof Usuario, 401);
        $d = $this->validated();
        $zona = new DateTimeZone(ConfiguracionTenant::actual()->zona_horaria ?? 'America/Mexico_City');
        // Hoy sale del reloj de Laravel (como el resto del sistema), así las pruebas pueden fijar la fecha.
        $hoy = CarbonImmutable::now($zona)->format('Y-m-d');
        $desde = (string) ($d['desde'] ?? substr($hoy, 0, 7).'-01');
        $hasta = (string) ($d['hasta'] ?? $hoy);
        $inicio = new DateTimeImmutable($desde, $zona);
        $fin = new DateTimeImmutable($hasta, $zona);
        if ($fin < $inicio || (int) $inicio->diff($fin)->days > 366) {
            throw ValidationException::withMessages(['hasta' => 'El rango debe ser valido y de maximo 366 dias.']);
        }

        return new ConsultarKardexGeneralDto((int) ($d['page'] ?? 1), (int) ($d['rows'] ?? 25), SucursalOperacion::paraFiltro($u, isset($d['sucursal_id']) ? (int) $d['sucursal_id'] : null), $desde, $hasta, $d['filtro_tipo'] ?? null, isset($d['filtro_variante']) ? (int) $d['filtro_variante'] : null, isset($d['filtro_usuario']) ? (int) $d['filtro_usuario'] : null, trim((string) ($d['q'] ?? '')) ?: null);
    }
}
