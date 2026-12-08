<?php

declare(strict_types=1);

namespace App\Aplicacion\UnidadesMedida;

use App\Modules\Inventario\Support\UnidadDeVariante;
use App\Modules\UnidadesMedida\Dtos\UnidadMedidaDto;
use App\Modules\UnidadesMedida\Exceptions\UnidadConCantidadesFraccionariasException;
use App\Modules\UnidadesMedida\Models\UnidadMedida;
use App\Modules\UnidadesMedida\Services\UnidadMedidaService;
use Illuminate\Support\Facades\DB;

final class ActualizarUnidadMedida
{
    public function __construct(private readonly UnidadMedidaService $service) {}

    public function ejecutar(UnidadMedidaDto $dto, int $id): UnidadMedida
    {
        $operacion = function () use ($dto, $id) {
            $unidad = UnidadMedida::query()->whereKey($id)->lockForUpdate()->firstOrFail();
            $tipoAnterior = $unidad->getAttribute('tipo');
            $datos = $dto->datosPresentes();
            if (($datos['tipo'] ?? null) === 'entero' && $tipoAnterior !== 'entero') {
                $this->exigirSinCantidadesFraccionarias($unidad->id);
            }

            $actualizada = $this->service->actualizarConUnidad($unidad, $datos);

            // D5: las variantes de la unidad heredan su tipo (es_granel).
            if ($actualizada->getAttribute('tipo') !== $tipoAnterior) {
                UnidadDeVariante::sincronizarGranel($actualizada->id);
            }

            return $actualizada;
        };

        return DB::transactionLevel() > 0 ? $operacion() : DB::transaction($operacion);
    }

    /**
     * D5: una unidad no pasa a entera si deja con decimales una operación abierta: un apartado
     * activo o una venta suspendida. Cuenta en todos los negocios porque una unidad global es
     * compartida.
     */
    private function exigirSinCantidadesFraccionarias(int $unidadId): void
    {
        $apartados = DB::table('apartado_detalles as d')
            ->join('apartados as a', 'a.id', '=', 'd.apartado_id')
            ->join('producto_variantes as v', 'v.id', '=', 'd.variante_id')
            ->where('v.unidad_medida_id', $unidadId)
            ->where('a.estado', 'activo')
            ->whereRaw('d.cantidad <> ROUND(d.cantidad, 0)')
            ->distinct()->count('a.id');
        $suspendidas = DB::table('venta_suspendida_lineas as l')
            ->join('producto_variantes as v', 'v.id', '=', 'l.variante_id')
            ->where('v.unidad_medida_id', $unidadId)
            ->whereRaw('l.cantidad <> ROUND(l.cantidad, 0)')
            ->distinct()->count('l.venta_suspendida_id');

        if ($apartados > 0 || $suspendidas > 0) {
            throw new UnidadConCantidadesFraccionariasException($unidadId, $apartados, $suspendidas);
        }
    }
}
