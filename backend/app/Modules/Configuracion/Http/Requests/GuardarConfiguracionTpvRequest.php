<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Http\Requests;

use App\Modules\Configuracion\Dtos\ConfiguracionTpvDto;
use App\Modules\Configuracion\Enums\HerramientaTpv;
use App\Modules\Configuracion\Support\CamposConfiguracionTpv as Campos;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Support\ReglasTenant;
use Illuminate\Validation\Rule;

class GuardarConfiguracionTpvRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        $tenantId = $this->tenantId();
        $opcional = ['sometimes', $this->hereda() ? 'nullable' : 'required'];
        $reglas = [
            'ancho_carrito' => [...$opcional, 'integer', 'between:28,44'],
            Campos::METODO => ['sometimes', 'nullable', 'integer', ReglasTenant::existe('metodos_pago', $tenantId)->where('activo', true)],
            'atributos_visibles.*' => ['required', 'integer', 'distinct', ReglasTenant::existe('atributos', $tenantId)],
            'herramientas.*' => ['required', 'distinct', Rule::enum(HerramientaTpv::class)],
        ];
        foreach (Campos::ENUMS as $campo => $enum) {
            $reglas[$campo] = [...$opcional, 'string', Rule::enum($enum)];
        }
        foreach (Campos::BOOLEANOS as $campo) {
            $reglas[$campo] = [...$opcional, 'boolean'];
        }
        foreach (Campos::LISTAS as $campo) {
            $reglas[$campo] = ['sometimes', ...($this->hereda() ? ['nullable'] : []), 'array', 'list'];
        }

        return $reglas;
    }

    protected function hereda(): bool
    {
        return false;
    }

    public function toDto(): ConfiguracionTpvDto
    {
        /** @var array<string, bool|int|string|list<string>|list<int>|null> $datos */
        $datos = $this->validated();

        return new ConfiguracionTpvDto($datos);
    }
}
