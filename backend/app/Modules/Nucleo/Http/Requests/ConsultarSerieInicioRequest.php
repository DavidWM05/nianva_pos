<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Http\Requests;

use App\Modules\Nucleo\Dtos\ConsultarSerieInicioDto;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\SucursalOperacion;

final class ConsultarSerieInicioRequest extends SolicitudNegocio
{
    public const PERIODOS = ['7d', '30d', '12m'];

    /** @return array{periodo: list<string>, sucursal_id: list<string>} */
    public function rules(): array
    {
        return [
            'periodo' => ['required', 'string', 'in:'.implode(',', self::PERIODOS)],
            'sucursal_id' => ['sometimes', 'integer', 'min:1'],
        ];
    }

    public function toDto(): ConsultarSerieInicioDto
    {
        $usuario = $this->user();
        abort_unless($usuario instanceof Usuario, 401);
        $sucursalId = $this->validated('sucursal_id');
        /** @var '7d'|'30d'|'12m' $periodo */
        $periodo = (string) $this->validated('periodo');

        return new ConsultarSerieInicioDto(
            SucursalOperacion::paraFiltro($usuario, $sucursalId === null ? null : (int) $sucursalId),
            $periodo,
        );
    }
}
