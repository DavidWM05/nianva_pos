<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Dtos;

use App\Modules\Configuracion\Support\CamposConfiguracionTpv;
use Illuminate\Support\Arr;

final readonly class ConfiguracionTpvDto
{
    /**
     * @param  array<string, bool|int|string|list<string>|list<int>|null>  $datos
     */
    public function __construct(private array $datos) {}

    /** @return list<string> */
    public function camposPresentes(): array
    {
        return array_keys($this->datos);
    }

    /** @return array<string, bool|int|string|null> */
    public function escalares(): array
    {
        /** @var array<string, bool|int|string|null> */
        return Arr::only($this->datos, CamposConfiguracionTpv::escalares());
    }

    /** @return array<string, list<string>|list<int>|null> */
    public function listas(): array
    {
        /** @var array<string, list<string>|list<int>|null> */
        return Arr::only($this->datos, CamposConfiguracionTpv::LISTAS);
    }
}
