<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Aplicacion\Folios\Folios;
use App\Modules\Inventario\Dtos\CompraDto;
use App\Modules\Inventario\Dtos\LineaCompraDto;
use App\Modules\Inventario\Dtos\MovimientoInventarioDto;
use App\Modules\Inventario\Exceptions\ProveedorInactivoException;
use App\Modules\Inventario\Models\Compra;
use App\Modules\Inventario\Models\Proveedor;
use App\Modules\Inventario\Services\InventarioService;
use App\Modules\Inventario\Support\ReglasVariante;
use App\Modules\Nucleo\Models\Usuario;
use App\Modules\Nucleo\Support\SucursalOperacion;
use Illuminate\Support\Facades\DB;

final class RegistrarCompra
{
    public function __construct(private readonly InventarioService $inventarioService, private readonly RegistrarMovimiento $movimiento, private readonly BloqueosLotes $bloqueos) {}

    /** Reutiliza la transacción de la Action llamadora cuando exista. */
    public function ejecutar(CompraDto $dto, Usuario $usuario): Compra
    {
        $operacion = function () use ($dto, $usuario): Compra {
            $sucursalId = SucursalOperacion::paraEscritura($usuario, $dto->sucursalId);
            $items = array_map(static fn (LineaCompraDto $linea): array => ['variante_id' => $linea->varianteId, 'cantidad' => $linea->cantidad, 'precio_compra' => $linea->precioCompra, 'lote' => $linea->lote], $dto->items);
            $tenantId = (int) $usuario->getAttribute('tenant_id');
            ReglasVariante::exigirActivas($tenantId, array_column($items, 'variante_id'));
            $proveedor = Proveedor::sinTenant()->where('tenant_id', $tenantId)->whereKey($dto->proveedorId)->firstOrFail();
            if (! $proveedor->getAttribute('activo')) {
                throw new ProveedorInactivoException;
            }
            $variantes = array_values(array_unique(array_column($items, 'variante_id')));
            sort($variantes);
            VariantesDeServicio::rechazar($variantes, $tenantId);
            $stocks = [];
            foreach ($variantes as $varianteId) {
                $stocks[$varianteId] = $this->movimiento->bloquearStock(new MovimientoInventarioDto($varianteId, $sucursalId, 'entrada', 1, 'compra', $usuario->id));
            }

            $lotes = [];
            foreach ($stocks as $varianteId => $stock) {
                $producto = $this->bloqueos->productoDe($stock);
                if ($producto->getAttribute('maneja_lotes')) {
                    $lotes[$varianteId] = $this->bloqueos->paraStock($stock, $tenantId);
                }
            }

            return $this->inventarioService->registrarCompraConStocks([
                'tenant_id' => (int) $usuario->getAttribute('tenant_id'),
                'sucursal_id' => $sucursalId,
                'usuario_id' => $usuario->id,
                'proveedor_id' => $dto->proveedorId,
                'numero_comprobante' => $dto->numeroComprobante,
            ], $items, $stocks, Folios::asignar((int) $usuario->getAttribute('tenant_id'), $sucursalId, 'CO'), $lotes);
        };

        return DB::transactionLevel() > 0 ? $operacion() : DB::transaction($operacion);
    }
}
