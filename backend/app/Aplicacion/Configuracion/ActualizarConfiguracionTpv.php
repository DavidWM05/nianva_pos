<?php

declare(strict_types=1);

namespace App\Aplicacion\Configuracion;

use App\Modules\Configuracion\Dtos\ConfiguracionTpvDto;
use App\Modules\Configuracion\Models\ConfiguracionTpvTenant;
use App\Modules\Configuracion\Models\ConfiguracionTpvTerminal;
use App\Modules\Configuracion\Services\ConfiguracionTpvEfectiva;
use App\Modules\Configuracion\Support\CamposConfiguracionTpv as Campos;
use App\Modules\Nucleo\Models\Tenant;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

final class ActualizarConfiguracionTpv
{
    public function __construct(private readonly ConfiguracionTpvEfectiva $efectiva) {}

    public function guardarNegocio(int $tenantId, ConfiguracionTpvDto $cambios): void
    {
        DB::transaction(function () use ($tenantId, $cambios): void {
            $this->bloquearNegocio($tenantId);
            $fila = $this->efectiva->negocio($tenantId) ?? new ConfiguracionTpvTenant([
                'tenant_id' => $tenantId,
                ...Arr::only($this->efectiva->valoresDelGiro($tenantId), Campos::escalares()),
            ]);
            $mascara = (int) $fila->getAttribute('campos_personalizados');
            foreach ($cambios->camposPresentes() as $campo) {
                $mascara |= Campos::bit($campo);
            }
            $fila->fill([...$cambios->escalares(), 'campos_personalizados' => $mascara])->save();
            $this->guardarListas($fila, $tenantId, $cambios->listas());
        });
    }

    public function guardarTerminal(int $tenantId, int $terminalId, ConfiguracionTpvDto $cambios): void
    {
        DB::transaction(function () use ($tenantId, $terminalId, $cambios): void {
            $this->bloquearNegocio($tenantId);
            $this->escribirTerminal($tenantId, $terminalId, $cambios);
        });
    }

    public function restaurarTerminal(int $tenantId, int $terminalId): void
    {
        DB::transaction(function () use ($tenantId, $terminalId): void {
            $this->bloquearNegocio($tenantId);
            $this->borrarTerminal($this->efectiva->terminal($tenantId, $terminalId));
        });
    }

    public function copiarTerminal(int $tenantId, int $terminalId, int $origenId): void
    {
        DB::transaction(function () use ($tenantId, $terminalId, $origenId): void {
            $this->bloquearNegocio($tenantId);
            $origen = $this->efectiva->terminal($tenantId, $origenId);
            $personalizacion = $origen === null ? null : $this->efectiva->personalizados($origen);
            $this->borrarTerminal($this->efectiva->terminal($tenantId, $terminalId));
            if ($personalizacion !== null) {
                $this->escribirTerminal($tenantId, $terminalId, new ConfiguracionTpvDto($personalizacion));
            }
        });
    }

    private function bloquearNegocio(int $tenantId): void
    {
        Tenant::query()->whereKey($tenantId)->lockForUpdate()->firstOrFail();
    }

    private function escribirTerminal(int $tenantId, int $terminalId, ConfiguracionTpvDto $cambios): void
    {
        $fila = $this->efectiva->terminal($tenantId, $terminalId)
            ?? new ConfiguracionTpvTerminal(['tenant_id' => $tenantId, 'terminal_id' => $terminalId]);
        $listas = $cambios->listas();
        $fila->fill($cambios->escalares());
        foreach (['atributos_visibles' => 'atributos_personalizados', 'herramientas' => 'herramientas_personalizadas'] as $campo => $bandera) {
            if (array_key_exists($campo, $listas)) {
                $fila->setAttribute($bandera, $listas[$campo] === null ? null : true);
            }
        }
        $fila->save();
        $this->guardarListas($fila, $tenantId, $listas);
    }

    /** @param array<string, list<string>|list<int>|null> $listas */
    private function guardarListas(ConfiguracionTpvTenant|ConfiguracionTpvTerminal $fila, int $tenantId, array $listas): void
    {
        if (array_key_exists('atributos_visibles', $listas)) {
            $fila->atributos()->get()->each->delete();
            foreach ($listas['atributos_visibles'] ?? [] as $orden => $id) {
                $fila->atributos()->create(['tenant_id' => $tenantId, 'atributo_id' => $id, 'orden' => $orden]);
            }
        }
        if (array_key_exists('herramientas', $listas)) {
            $fila->herramientas()->get()->each->delete();
            foreach ($listas['herramientas'] ?? [] as $orden => $herramienta) {
                $fila->herramientas()->create(['tenant_id' => $tenantId, 'herramienta' => $herramienta, 'orden' => $orden]);
            }
        }
    }

    private function borrarTerminal(?ConfiguracionTpvTerminal $fila): void
    {
        if ($fila !== null) {
            $fila->atributos()->get()->each->delete();
            $fila->herramientas()->get()->each->delete();
            $fila->delete();
        }
    }
}
