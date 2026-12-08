<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Configuracion\Models\ConfiguracionTenant;
use App\Modules\Inventario\Dtos\CargaInicialInventarioDto;
use App\Modules\Inventario\Dtos\ProductoRapido;
use App\Modules\Inventario\Dtos\ProductoRapidoDto;
use App\Modules\Inventario\Models\Producto;
use App\Modules\Inventario\Models\ProductoVariante;
use App\Modules\Inventario\Support\CodigoBarrasInterno;
use App\Modules\Nucleo\Models\Usuario;
use Illuminate\Support\Facades\DB;

/**
 * D4: crea el producto con su variante única y, si llega, carga la existencia en tienda como
 * saldo inicial por la misma ruta que CargarStockInicial (D17). Cargar existencia pide
 * inventario.editar, igual que la carga inicial; sin él, nada se crea.
 */
final class CrearProductoRapido
{
    public function __construct(private readonly CargarStockInicial $cargar) {}

    public function ejecutar(Usuario $usuario, ProductoRapidoDto $dto): ProductoRapido
    {
        $conExistencia = $dto->existencia !== null && $dto->existencia > 0;
        abort_if($conExistencia && ! $usuario->tienePermiso('inventario.editar'), 403);

        return DB::transaction(function () use ($dto, $conExistencia): ProductoRapido {
            $producto = Producto::query()->create([
                'tenant_id' => $dto->tenantId,
                'nombre' => $dto->nombre,
                'tipo' => $dto->tipo,
                'categoria_id' => $dto->categoriaId,
                'precio_compra' => $dto->costo,
                'precio_venta' => $dto->precioVenta,
                'activo' => true,
            ]);
            $codigo = $dto->codigoBarras;
            if ($codigo === null && ConfiguracionTenant::actual()?->getAttribute('codigo_barras_automatico')) {
                $codigo = CodigoBarrasInterno::generar($dto->tenantId);
            }
            $variante = ProductoVariante::query()->create([
                'producto_id' => $producto->id, 'codigo_barras' => $codigo, 'unidad_medida_id' => $dto->unidadMedidaId, 'activo' => true,
            ]);
            if ($conExistencia && $dto->existencia !== null) {
                $this->cargar->ejecutar(new CargaInicialInventarioDto($variante->id, $dto->sucursalId, $dto->existencia, $dto->usuarioId));
            }

            return new ProductoRapido($producto->refresh(), $variante, $conExistencia ? $dto->existencia : null);
        });
    }
}
