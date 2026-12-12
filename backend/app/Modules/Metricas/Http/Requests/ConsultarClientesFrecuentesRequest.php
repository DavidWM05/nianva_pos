<?php

declare(strict_types=1);

namespace App\Modules\Metricas\Http\Requests;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Metricas\Dtos\ConsultarClientesFrecuentesDto;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\ReglasTenant;
use App\Modules\Nucleo\Support\SucursalOperacion;
use DateTimeImmutable;
use DateTimeZone;
use Illuminate\Validation\ValidationException;

final class ConsultarClientesFrecuentesRequest extends SolicitudNegocio
{
    /** @return array<string, list<mixed>> */
    public function rules(): array
    {
        return ['page' => ['sometimes', 'integer', 'min:1'], 'rows' => ['sometimes', 'integer', 'between:1,100'], 'sucursal_id' => ['nullable', 'integer', ReglasTenant::existe('sucursales', $this->tenantId())], 'desde' => ['nullable', 'date'], 'hasta' => ['nullable', 'date', 'after_or_equal:desde'], 'minimo_compras' => ['sometimes', 'integer', 'min:1']];
    }

    public function toDto(): ConsultarClientesFrecuentesDto
    {
        $u = $this->user();
        abort_unless($u instanceof Usuario, 401);
        $d = $this->validated();
        $z = new DateTimeZone(ConfiguracionTenant::actual()->zona_horaria ?? 'America/Mexico_City');
        $hoy = (new DateTimeImmutable('now', $z))->format('Y-m-d');
        $desde = (string) ($d['desde'] ?? substr($hoy, 0, 7).'-01');
        $hasta = (string) ($d['hasta'] ?? $hoy);
        if ((new DateTimeImmutable($desde, $z))->diff(new DateTimeImmutable($hasta, $z))->days > 366) {
            throw ValidationException::withMessages(['hasta' => 'Maximo 366 dias.']);
        }

        return new ConsultarClientesFrecuentesDto((int) ($d['page'] ?? 1), (int) ($d['rows'] ?? 25), SucursalOperacion::paraFiltro($u, isset($d['sucursal_id']) ? (int) $d['sucursal_id'] : null), $desde, $hasta, (int) ($d['minimo_compras'] ?? 1));
    }
}
