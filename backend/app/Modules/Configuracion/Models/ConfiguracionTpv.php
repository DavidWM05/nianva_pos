<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Models;

use App\Modules\Configuracion\Support\CamposConfiguracionTpv;

/** @property int $id */
trait ConfiguracionTpv
{
    public function getFillable(): array
    {
        return [
            ...CamposConfiguracionTpv::escalares(),
            'tenant_id', 'terminal_id', 'atributos_personalizados', 'herramientas_personalizadas', 'campos_personalizados',
        ];
    }

    protected function casts(): array
    {
        return [
            ...CamposConfiguracionTpv::ENUMS,
            ...array_fill_keys(CamposConfiguracionTpv::BOOLEANOS, 'boolean'),
            'ancho_carrito' => 'integer',
            'minutos_bloqueo' => 'integer',
            'metodo_pago_predeterminado_id' => 'integer',
            'atributos_personalizados' => 'boolean',
            'herramientas_personalizadas' => 'boolean',
        ];
    }
}
