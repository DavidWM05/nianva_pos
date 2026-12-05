<?php

declare(strict_types=1);

namespace App\Aplicacion\Ventas;

use App\Aplicacion\Clientes\ExigirClienteActivo;
use App\Modules\Inventario\Support\ReglasVariante;
use App\Modules\Precios\Support\ContextoPrecio;
use App\Modules\Tpv\Dtos\CotizarVentaDto;
use App\Modules\Tpv\Dtos\LineaVentaDto;
use App\Modules\Tpv\Services\VentaService;
use Carbon\CarbonImmutable;

final readonly class CotizarVenta
{
    public function __construct(private VentaService $ventaService) {}

    /** @return array{0: list<array<string, mixed>>, 1: float, 2: float} */
    public function ejecutar(CotizarVentaDto $dto, int $tenantId, ?int $sucursalId): array
    {
        if ($dto->clienteId !== null) {
            ExigirClienteActivo::ejecutar($tenantId, $dto->clienteId);
        }

        $items = array_map(
            fn (LineaVentaDto $item) => [
                'variante_id' => $item->varianteId,
                ...($item->presentacionId === null ? [] : ['presentacion_id' => $item->presentacionId]),
                'cantidad' => $item->cantidad,
            ],
            $dto->items,
        );
        ReglasVariante::exigirActivas($tenantId, array_column($items, 'variante_id'));

        return $this->ventaService->cotizarItemsConImpuestos($tenantId, $items, new ContextoPrecio($tenantId, $sucursalId, $dto->clienteId, CarbonImmutable::now(), $dto->listaPrecioId));
    }
}
