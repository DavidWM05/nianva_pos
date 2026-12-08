<?php

declare(strict_types=1);

namespace App\Aplicacion\Apartados;

use App\Aplicacion\Clientes\ExigirClienteActivo;
use App\Aplicacion\Folios\Folios;
use App\Aplicacion\Inventario\BloqueosLotes;
use App\Aplicacion\Inventario\RegistrarMovimiento;
use App\Aplicacion\Inventario\VariantesDeServicio;
use App\Modules\Apartados\Dtos\CrearApartadoDto;
use App\Modules\Apartados\Dtos\LineaApartadoDto;
use App\Modules\Apartados\Models\Apartado;
use App\Modules\Apartados\Services\ApartadoService;
use App\Modules\Inventario\Dtos\MovimientoInventarioDto;
use App\Modules\Inventario\Support\ReglasVariante;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Precios\Support\ReglasListaPrecio;
use Illuminate\Support\Facades\DB;

final class CrearApartado
{
    public function __construct(private readonly ApartadoService $service, private readonly RegistrarMovimiento $movimiento, private readonly BloqueosLotes $bloqueosLotes) {}

    /** Participa de la transacción exterior; sus locks viven hasta el commit del llamador. */
    public function ejecutar(CrearApartadoDto $dto, Usuario $usuario): Apartado
    {
        $operacion = function () use ($dto, $usuario): Apartado {
            ExigirClienteActivo::ejecutar((int) $usuario->getAttribute('tenant_id'), $dto->clienteId);
            $items = array_map(static fn (LineaApartadoDto $linea): array => ['variante_id' => $linea->varianteId, 'cantidad' => $linea->cantidad], $dto->items);
            ReglasVariante::exigirActivas((int) $usuario->getAttribute('tenant_id'), array_column($items, 'variante_id'));
            ReglasListaPrecio::exigirActiva((int) $usuario->getAttribute('tenant_id'), $dto->listaPrecioId);
            $sucursalId = (int) $usuario->getAttribute('sucursal_id');
            $stocks = [];
            $variantes = array_values(array_unique(array_column($items, 'variante_id')));
            sort($variantes);
            $servicios = VariantesDeServicio::de($variantes, (int) $usuario->getAttribute('tenant_id'));
            $variantes = array_diff($variantes, $servicios->modelKeys());
            foreach ($variantes as $varianteId) {
                $stocks[$varianteId] = $this->movimiento->bloquearStock(new MovimientoInventarioDto($varianteId, $sucursalId, 'entrada', 1, 'ajuste', $usuario->id));
            }

            VariantesDeServicio::confirmar($servicios);
            $lotes = $this->bloqueosLotes->paraStocks($stocks, (int) $usuario->getAttribute('tenant_id'));

            return $this->service->crearApartadoConStocks([
                'tenant_id' => (int) $usuario->getAttribute('tenant_id'), 'sucursal_id' => $sucursalId,
                'usuario_id' => $usuario->id, 'cliente_id' => $dto->clienteId, 'lista_precio_id' => $dto->listaPrecioId,
                'fecha_vencimiento' => $dto->fechaVencimiento, 'notas' => $dto->notas,
            ], $items, $stocks, Folios::asignar((int) $usuario->getAttribute('tenant_id'), $sucursalId, 'A'), $lotes, VariantesDeServicio::costos($servicios, $sucursalId));
        };

        return DB::transactionLevel() > 0 ? $operacion() : DB::transaction($operacion);
    }
}
