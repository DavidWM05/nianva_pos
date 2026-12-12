<?php

declare(strict_types=1);

namespace App\Modules\Inventario\Http\Requests;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Inventario\Dtos\ConsultarReporteComprasDto;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\ReglasTenant;
use App\Modules\Nucleo\Support\SucursalOperacion;
use DateTimeImmutable;
use DateTimeZone;
use Illuminate\Validation\ValidationException;

final class ConsultarReporteComprasRequest extends SolicitudNegocio
{
    /** @return array<string, list<mixed>> */
    public function rules(): array
    {
        return ['page' => ['sometimes', 'integer', 'min:1'], 'rows' => ['sometimes', 'integer', 'between:1,100'], 'sucursal_id' => ['nullable', 'integer', ReglasTenant::existe('sucursales', $this->tenantId())], 'desde' => ['nullable', 'date'], 'hasta' => ['nullable', 'date', 'after_or_equal:desde'], 'filtro_proveedor' => ['nullable', 'integer', ReglasTenant::existe('proveedores', $this->tenantId())], 'filtro_usuario' => ['nullable', 'integer', ReglasTenant::existe('usuarios', $this->tenantId())]];
    }

    public function toDto(): ConsultarReporteComprasDto
    {
        $u = $this->user();
        abort_unless($u instanceof Usuario, 401);
        $d = $this->validated();
        $zona = new DateTimeZone(ConfiguracionTenant::actual()->zona_horaria ?? 'America/Mexico_City');
        $hoy = (new DateTimeImmutable('now', $zona))->format('Y-m-d');
        $desde = (string) ($d['desde'] ?? substr($hoy, 0, 7).'-01');
        $hasta = (string) ($d['hasta'] ?? $hoy);
        if ((new DateTimeImmutable($desde, $zona))->diff(new DateTimeImmutable($hasta, $zona))->days > 366) {
            throw ValidationException::withMessages(['hasta' => 'Maximo 366 dias.']);
        }

        return new ConsultarReporteComprasDto((int) ($d['page'] ?? 1), (int) ($d['rows'] ?? 25), SucursalOperacion::paraFiltro($u, isset($d['sucursal_id']) ? (int) $d['sucursal_id'] : null), $desde, $hasta, isset($d['filtro_proveedor']) ? (int) $d['filtro_proveedor'] : null, isset($d['filtro_usuario']) ? (int) $d['filtro_usuario'] : null);
    }
}
