<?php

declare(strict_types=1);

namespace App\Aplicacion\Precios;

use App\Aplicacion\Clientes\ExigirClienteActivo;
use App\Modules\Precios\Dtos\AsignarListaPrecioClienteDto;
use App\Modules\Precios\Models\ListaPrecio;
use App\Modules\Precios\Models\ListaPrecioCliente;
use App\Modules\Precios\Services\ListaPrecioService;
use App\Modules\Precios\Support\ReglasListaPrecio;
use Illuminate\Support\Facades\DB;

final readonly class AsignarClienteALista
{
    public function __construct(private ListaPrecioService $servicio) {}

    public function ejecutar(ListaPrecio $lista, AsignarListaPrecioClienteDto $dto): ListaPrecioCliente
    {
        return DB::transaction(function () use ($lista, $dto): ListaPrecioCliente {
            $tenantId = (int) $lista->getAttribute('tenant_id');
            ReglasListaPrecio::exigirActiva($tenantId, (int) $lista->getKey());
            ExigirClienteActivo::ejecutar($tenantId, $dto->clienteId);

            return $this->servicio->asignarCliente($lista, $dto);
        });
    }
}
