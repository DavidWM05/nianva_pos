<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Http\Requests;

use App\Modules\Configuracion\Dtos\CopiarConfiguracionTpvDto;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Models\Terminal;
use App\Modules\Nucleo\Support\ReglasTenant;

final class CopiarConfiguracionTpvRequest extends SolicitudNegocio
{
    public function authorize(): bool
    {
        $origen = $this->input('terminal_origen_id');
        if ((is_int($origen) || (is_string($origen) && ctype_digit($origen)))
            && ! Terminal::query()->where('tenant_id', $this->tenantId())->whereKey($origen)->exists()) {
            abort(404);
        }

        return true;
    }

    /** @return array<string, mixed> */
    public function rules(): array
    {
        $tenantId = $this->tenantId();

        return [
            'terminal_origen_id' => ['required', 'integer', ReglasTenant::existe('terminales', $tenantId)],
        ];
    }

    public function toDto(): CopiarConfiguracionTpvDto
    {
        return new CopiarConfiguracionTpvDto((int) $this->validated('terminal_origen_id'));
    }
}
