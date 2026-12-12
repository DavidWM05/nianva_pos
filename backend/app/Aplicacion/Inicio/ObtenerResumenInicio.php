<?php

namespace App\Aplicacion\Inicio;

use App\Aplicacion\Inventario\ConsultarTraspaso;
use App\Aplicacion\Inventario\ListarLotes;
use App\Aplicacion\Ventas\PresentarRankingVariantes;
use App\Modules\Apartados\Models\Apartado;
use App\Modules\Metricas\Services\ActividadOperativa;
use App\Modules\Metricas\Services\CrearContextoMetricas;
use App\Modules\Metricas\Services\ExistenciasMetricas;
use App\Modules\Metricas\Services\RentabilidadComercial;
use App\Modules\Metricas\Services\VentasComerciales;
use App\Modules\Metricas\Valores\ContextoMetricas;
use App\Modules\Nucleo\Dtos\ConsultarInicioDto;
use App\Modules\Nucleo\Services\Planes;
use App\Modules\Nucleo\Support\DecimalApi;
use App\Modules\Nucleo\Support\Dinero;
use DateTimeImmutable;
use DateTimeZone;
use Illuminate\Support\Collection;

/**
 * Caso de uso de resumen de inicio que cruza Nucleo con Tpv y Apartados
 * (ARQ-03). Solo lectura: no abre transaccion.
 */
class ObtenerResumenInicio
{
    public function __construct(
        private readonly CrearContextoMetricas $contextos,
        private readonly VentasComerciales $ventas,
        private readonly PresentarRankingVariantes $ranking,
        private readonly ActividadOperativa $actividad,
        private readonly ExistenciasMetricas $existencias,
        private readonly RentabilidadComercial $rentabilidad,
        private readonly ListarLotes $lotes,
        private readonly ConsultarTraspaso $traspasos,
        private readonly Planes $planes,
    ) {}

    /**
     * cliente_nombre sin `?->`: con el operador nullsafe Scramble lo documentaba como string, y
     * un apartado sin cliente lo deja en null. fecha_vencimiento nunca es null aqui (la consulta
     * filtra whereNotNull); el `?? throw` se lo dice al contrato (ARQ-12b).
     *
     * C4: `$sucursalReceptora` es la sucursal del usuario si puede recibir traspasos (null si no).
     * La tarjeta «Traspasos por recibir» cuenta los que van hacia la sucursal del resumen, o hacia
     * la del usuario cuando el resumen es de todas, y solo con la feature multisucursal.
     *
     * @return array{fecha_corte: string, zona_horaria: string, sucursal_id: ?int, ventas_hoy: array{cantidad: int, total: string}, gastos_hoy: string, ventas_netas_comerciales_mes: string, rentabilidad_mes?: array{ingreso_sin_iva: string, costo_neto_ventas: string, utilidad_bruta: string, margen_porcentaje: ?string, merma: string, resultado_despues_merma: string, lineas_sin_costo: int}, productos_activos: int, alertas_stock_bajo: int, lotes_por_caducar?: int, traspasos_por_recibir?: int, comparaciones: array{ventas_hoy: array{anterior: string, variacion_porcentaje: ?string, desde: string, hasta: string}, tickets_hoy: array{anterior: int, variacion_porcentaje: ?string, desde: string, hasta: string}, gastos_hoy: array{anterior: string, variacion_porcentaje: ?string, desde: string, hasta: string}, ventas_netas_comerciales_mes: array{anterior: string, variacion_porcentaje: ?string, desde: string, hasta: string}}, ventas_ultimos_siete_dias: list<array{fecha: string, vendido: string, ventas_netas_comerciales: string}>, ranking_variantes: list<array{unidad: array{id: int, nombre: ?string}, variantes: list<array{variante_id: int, producto_nombre: ?string, variante_nombre: ?string, cantidad_base: string}>}>, apartados_por_vencer: Collection<int, array{id: string, folio: ?string, cliente_nombre: ?string, fecha_vencimiento: string, dias_para_vencer: int, total: string, total_abonado: string}>}
     */
    public function ejecutar(ConsultarInicioDto $consulta, bool $puedeVerCostos = false, bool $puedeVerLotes = false, ?int $sucursalReceptora = null): array
    {
        $mes = $this->contextos->paraReporte($consulta->sucursalId);
        $dia = $mes->enPeriodo($mes->fechaCorte, $mes->fechaCorte);
        $ventasHoy = $this->ventas->totales($dia);
        $netoMes = $this->ventas->totales($mes)->neto();
        $fechaInicioSerie = (new DateTimeImmutable($mes->fechaCorte, $mes->zona))->modify('-6 days')->format('Y-m-d');
        $serie = $mes->enPeriodo($fechaInicioSerie, $mes->fechaCorte);
        $apartadosPorVencer = $this->actividad->apartadosPorVencer($dia);
        // UI-22: el día se compara con el mismo día de la semana anterior y el mes con el mismo tramo
        // del mes anterior, para no comparar un sábado con un viernes ni unos días con un mes completo.
        $fechaSemanaPasada = (new DateTimeImmutable($mes->fechaCorte, $mes->zona))->modify('-7 days')->format('Y-m-d');
        $semanaPasada = $mes->enPeriodo($fechaSemanaPasada, $fechaSemanaPasada);
        $ventasSemanaPasada = $this->ventas->totales($semanaPasada);
        [$desdeTramo, $hastaTramo] = $this->tramoDelMesAnterior($mes->fechaCorte, $mes->zona);
        $tramoAnterior = $mes->enPeriodo($desdeTramo, $hastaTramo);
        $gastosHoy = $this->actividad->gastos($dia);

        $resumen = [
            'fecha_corte' => $mes->fechaCorte,
            'zona_horaria' => $mes->zona->getName(),
            'sucursal_id' => $mes->sucursalId,
            'ventas_hoy' => ['cantidad' => $ventasHoy->tickets, 'total' => $ventasHoy->vendido->aCadena()],
            'gastos_hoy' => $gastosHoy,
            'ventas_netas_comerciales_mes' => $netoMes->aCadena(),
            'productos_activos' => $this->existencias->productosActivos($dia),
            'alertas_stock_bajo' => $this->existencias->alertasStockBajo($dia),
            'comparaciones' => [
                'ventas_hoy' => $this->compararDinero($ventasHoy->vendido, $ventasSemanaPasada->vendido, $semanaPasada),
                'tickets_hoy' => [
                    'anterior' => $ventasSemanaPasada->tickets,
                    'variacion_porcentaje' => $this->variacion($ventasHoy->tickets, $ventasSemanaPasada->tickets),
                    'desde' => $semanaPasada->periodo->desde,
                    'hasta' => $semanaPasada->periodo->hasta,
                ],
                'gastos_hoy' => $this->compararDinero(Dinero::desde($gastosHoy), Dinero::desde($this->actividad->gastos($semanaPasada)), $semanaPasada),
                'ventas_netas_comerciales_mes' => $this->compararDinero($netoMes, $this->ventas->totales($tramoAnterior)->neto(), $tramoAnterior),
            ],
            'ventas_ultimos_siete_dias' => $this->ventas->porDia($serie),
            'ranking_variantes' => $this->ranking->ejecutar($mes),
            'apartados_por_vencer' => $apartadosPorVencer->map(function (Apartado $apartado) use ($dia) {
                $vencimiento = substr((string) ($apartado->getRawOriginal('fecha_vencimiento') ?? throw new \LogicException('Apartado por vencer sin fecha de vencimiento.')), 0, 10);
                $corte = new DateTimeImmutable($dia->fechaCorte, $dia->zona);
                $diasParaVencer = (int) $corte->diff(new DateTimeImmutable($vencimiento, $dia->zona))->format('%r%a');

                return [
                    'id' => (string) $apartado->getAttribute('ulid'),
                    'folio' => $apartado->getAttribute('folio') === null ? null : (string) $apartado->getAttribute('folio'),
                    'cliente_nombre' => $apartado->cliente === null ? null : (string) $apartado->cliente->getAttribute('nombre'),
                    'fecha_vencimiento' => $vencimiento,
                    'dias_para_vencer' => $diasParaVencer,
                    'total' => DecimalApi::dinero($apartado->getAttribute('total')),
                    'total_abonado' => DecimalApi::dinero($apartado->getAttribute('total_abonado')),
                ];
            }),
        ];
        if ($puedeVerLotes) {
            $resumen['lotes_por_caducar'] = $this->lotes->contarPorCaducar($mes->tenantId, $mes->sucursalId, $mes->fechaCorte);
        }
        if ($sucursalReceptora !== null && $this->planes->deTenant($mes->tenantId)->incluye('multisucursal')) {
            $resumen['traspasos_por_recibir'] = $this->traspasos->contarPorRecibir($mes->tenantId, $mes->sucursalId ?? $sucursalReceptora);
        }
        if ($puedeVerCostos) {
            $resumen['rentabilidad_mes'] = $this->rentabilidad->totales($mes, $netoMes);
        }

        return $resumen;
    }

    /**
     * Del día 1 al mismo número de día del mes anterior; si ese mes es más corto, hasta su último día.
     *
     * @return array{string, string}
     */
    private function tramoDelMesAnterior(string $fechaCorte, DateTimeZone $zona): array
    {
        $corte = new DateTimeImmutable($fechaCorte, $zona);
        $primero = $corte->modify('first day of previous month');
        $dia = min((int) $corte->format('j'), (int) $primero->format('t'));

        return [$primero->format('Y-m-d'), $primero->setDate((int) $primero->format('Y'), (int) $primero->format('n'), $dia)->format('Y-m-d')];
    }

    /** @return array{anterior: string, variacion_porcentaje: ?string, desde: string, hasta: string} */
    private function compararDinero(Dinero $actual, Dinero $anterior, ContextoMetricas $periodoAnterior): array
    {
        return [
            'anterior' => DecimalApi::dinero($anterior->aCadena()),
            'variacion_porcentaje' => $this->variacion($actual->centavos, $anterior->centavos),
            'desde' => $periodoAnterior->periodo->desde,
            'hasta' => $periodoAnterior->periodo->hasta,
        ];
    }

    /** Variación en porcentaje con dos decimales; con base 0 no hay porcentaje (UI-22). */
    private function variacion(int $actual, int $anterior): ?string
    {
        if ($anterior === 0) {
            return null;
        }

        return sprintf('%.2F', round(($actual - $anterior) * 100 / abs($anterior), 2));
    }
}
