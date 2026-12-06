<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Http\Requests;

use App\Modules\Configuracion\Dtos\ConfiguracionTpvDto;
use App\Modules\Configuracion\Enums\HerramientaTpv;
use App\Modules\Configuracion\Support\CamposConfiguracionTpv as Campos;
use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Nucleo\Models\ConfiguracionSeguridad;
use App\Modules\Nucleo\Support\ReglasTenant;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class GuardarConfiguracionTpvRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        $tenantId = $this->tenantId();
        $opcional = ['sometimes', $this->hereda() ? 'nullable' : 'required'];
        $reglas = [
            'minutos_bloqueo' => ['sometimes', 'nullable', 'integer', 'between:0,60'],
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

    /** @return list<\Closure(Validator): void> */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $minutos = $this->input('minutos_bloqueo');
                if ($validator->errors()->has('minutos_bloqueo') || ! is_numeric($minutos) || (int) $minutos === 0) {
                    return;
                }

                $expiracion = (int) (ConfiguracionSeguridad::actual()?->getAttribute('minutos_inactividad') ?? 30);
                if ((int) $minutos >= $expiracion) {
                    $validator->errors()->add('minutos_bloqueo', 'El bloqueo debe ocurrir antes de que expire la sesión.');
                }
            },
        ];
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
