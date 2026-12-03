<?php

declare(strict_types=1);

namespace App\Modules\Configuracion\Http\Controllers;

use App\Aplicacion\Configuracion\ActualizarConfiguracionTpv;
use App\Modules\Configuracion\Http\Requests\CopiarConfiguracionTpvRequest;
use App\Modules\Configuracion\Http\Requests\GuardarConfiguracionTpvRequest;
use App\Modules\Configuracion\Http\Requests\GuardarConfiguracionTpvTerminalRequest;
use App\Modules\Configuracion\Http\Resources\ConfiguracionTpvResource;
use App\Modules\Configuracion\Services\ConfiguracionTpvEfectiva;
use App\Modules\Nucleo\Models\Terminal;
use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Http\Response;

final class ConfiguracionTpvController
{
    public function __construct(private ConfiguracionTpvEfectiva $configuracion, private TenantContext $contexto, private ActualizarConfiguracionTpv $actualizar) {}

    public function show(): ConfiguracionTpvResource
    {
        return new ConfiguracionTpvResource($this->configuracion->resolver($this->tenantId()));
    }

    public function update(GuardarConfiguracionTpvRequest $request): ConfiguracionTpvResource
    {
        $this->actualizar->guardarNegocio($this->tenantId(), $request->toDto());

        return $this->show();
    }

    public function showTerminal(Terminal $terminal): ConfiguracionTpvResource
    {
        return new ConfiguracionTpvResource($this->configuracion->resolver($this->tenantId(), $terminal->id));
    }

    public function updateTerminal(GuardarConfiguracionTpvTerminalRequest $request, Terminal $terminal): ConfiguracionTpvResource
    {
        $this->actualizar->guardarTerminal($this->tenantId(), $terminal->id, $request->toDto());

        return $this->showTerminal($terminal);
    }

    public function destroyTerminal(Terminal $terminal): Response
    {
        $this->actualizar->restaurarTerminal($this->tenantId(), $terminal->id);

        return response()->noContent();
    }

    public function copiarTerminal(CopiarConfiguracionTpvRequest $request, Terminal $terminal): ConfiguracionTpvResource
    {
        $this->actualizar->copiarTerminal($this->tenantId(), $terminal->id, $request->toDto()->terminalOrigenId);

        return $this->showTerminal($terminal);
    }

    private function tenantId(): int
    {
        return $this->contexto->id() ?? abort(404);
    }
}
