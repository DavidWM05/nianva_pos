<?php

declare(strict_types=1);

namespace App\Modules\Precios\Http\Requests;

use App\Modules\Nucleo\Http\Requests\SolicitudNegocio;
use App\Modules\Precios\Dtos\GuardarEscalonesDto;
use App\Modules\Precios\Exceptions\EscalonesInvalidosException;
use App\Modules\Precios\Support\NormalizarEscalones;
use Illuminate\Contracts\Validation\Validator;

final class GuardarEscalonesRequest extends SolicitudNegocio
{
    /** @return array<string, mixed> */
    public function rules(): array
    {
        return [
            'escalones' => ['present', 'array', 'list', 'max:5'],
            'escalones.*' => ['array:cantidad_minima,precio'],
            'escalones.*.cantidad_minima' => ['required', 'numeric', 'decimal:0,3', 'min:1.001', 'max:99999999999.999'],
            'escalones.*.precio' => ['required', 'numeric', 'decimal:0,2', 'min:0.01', 'max:9999999999.99'],
        ];
    }

    protected function failedValidation(Validator $validator): never
    {
        $campo = array_key_first($validator->errors()->getMessages());
        if (is_string($campo) && preg_match('/^escalones\.(\d+)/', $campo, $partes)) {
            throw new EscalonesInvalidosException((int) $partes[1]);
        }

        $escalones = $this->input('escalones');

        throw new EscalonesInvalidosException(is_array($escalones) && count($escalones) > 5 ? 5 : 0);
    }

    public function toDto(): GuardarEscalonesDto
    {
        return NormalizarEscalones::ejecutar($this->validated('escalones'));
    }
}
