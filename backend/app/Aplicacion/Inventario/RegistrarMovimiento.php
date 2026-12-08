<?php

declare(strict_types=1);

namespace App\Aplicacion\Inventario;

use App\Modules\Inventario\Dtos\MovimientoInventarioDto;
use App\Modules\Inventario\Exceptions\LoteRequeridoException;
use App\Modules\Inventario\Models\InventarioLote;
use App\Modules\Inventario\Models\InventarioStock;
use App\Modules\Inventario\Models\Kardex;
use App\Modules\Inventario\Services\InventarioService;
use App\Modules\Nucleo\Scopes\TenantScopeViaRelacion;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\DB;

final class RegistrarMovimiento
{
    public function __construct(private readonly InventarioService $inventarioService, private readonly BloqueosLotes $bloqueos) {}

    /** Dentro de otra Action reutiliza su transacción y mantiene el bloqueo hasta su commit. */
    public function ejecutar(MovimientoInventarioDto $dto): Kardex
    {
        $operacion = function () use ($dto): Kardex {
            VariantesDeServicio::rechazar([$dto->varianteId]);
            $stock = $this->bloquearStock($dto);

            $producto = $this->bloqueos->productoDe($stock);
            $lote = null;
            if ($producto->getAttribute('maneja_lotes')) {
                $lotes = $this->bloqueos->paraStock($stock, $producto->tenant_id);
                if ($dto->tipo === 'entrada') {
                    $lote = $this->inventarioService->agregarAlLote($stock, $producto->tenant_id, $lotes, $dto->cantidad, $dto->lote);
                } else {
                    $lote = $this->loteDeSalida($lotes, $dto->loteUlid);
                    $this->inventarioService->descontarDelLote($stock, $lote, $dto->cantidad);
                }
            }

            return $this->inventarioService->registrarMovimientoConStock($stock, $dto->tipo, $dto->cantidad, $dto->motivo, $dto->usuarioId, $dto->referenciaTabla, $dto->referenciaId, $dto->costoUnitario, $lote, $dto->motivoDetalle);
        };

        return DB::transactionLevel() > 0 ? $operacion() : DB::transaction($operacion);
    }

    /** @param list<InventarioLote> $lotes */
    private function loteDeSalida(array $lotes, ?string $ulid): InventarioLote
    {
        if ($ulid === null) {
            throw new LoteRequeridoException;
        }
        foreach ($lotes as $lote) {
            if ($lote->getAttribute('ulid') === $ulid) {
                return $lote;
            }
        }

        throw (new ModelNotFoundException)->setModel(InventarioLote::class, [$ulid]);
    }

    /** Para Actions compuestas: asegura la fila y la bloquea sin abrir otra transacción. */
    public function bloquearStock(MovimientoInventarioDto $dto): InventarioStock
    {
        return $this->bloquearStockDe($dto->varianteId, $dto->sucursalId, $dto->usuarioId);
    }

    public function bloquearStockDe(int $varianteId, int $sucursalId, int $usuarioId): InventarioStock
    {
        // sinTenant (aquí withoutGlobalScope): esta capa ya recibe ids explicitos y validados
        // (verificarMismoTenant arriba); consultar con el scope normal
        // aqui podria hacer que una fila EXISTENTE mal filtrada parezca
        // "no encontrada". La fila ya existe (recien creada arriba o de
        // antes) asi que lockForUpdate ahora si bloquea sobre una fila
        // real y serializa cualquier otro movimiento concurrente sobre
        // la misma variante+sucursal hasta que esta transaccion termine.
        $this->inventarioService->asegurarStock($varianteId, $sucursalId, $usuarioId);

        return InventarioStock::query()->withoutGlobalScope(TenantScopeViaRelacion::class)
            ->where('sucursal_id', $sucursalId)
            ->where('variante_id', $varianteId)
            ->lockForUpdate()
            ->firstOrFail();
    }
}
