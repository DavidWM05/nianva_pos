<?php

declare(strict_types=1);

namespace App\Aplicacion\Inicio;

use App\Modules\Metricas\Services\CrearContextoMetricas;
use App\Modules\Metricas\Services\VentasComerciales;
use App\Modules\Nucleo\Dtos\ConsultarSerieInicioDto;
use App\Modules\Nucleo\Support\Dinero;
use DateTimeImmutable;

/**
 * Serie de ventas del Inicio para la gráfica con selector de periodo (UI-22). Solo lectura.
 * 7 y 30 días llevan un punto por día y 12 meses uno por mes; los días sin ventas van en cero.
 */
class ObtenerSerieInicio
{
    public function __construct(
        private readonly CrearContextoMetricas $contextos,
        private readonly VentasComerciales $ventas,
    ) {}

    /**
     * @return array{periodo: string, agrupacion: string, desde: string, hasta: string, puntos: list<array{fecha: string, vendido: string, ventas_netas_comerciales: string}>}
     */
    public function ejecutar(ConsultarSerieInicioDto $consulta): array
    {
        $base = $this->contextos->paraReporte($consulta->sucursalId);
        $corte = new DateTimeImmutable($base->fechaCorte, $base->zona);
        $porMes = $consulta->periodo === '12m';
        $desde = match ($consulta->periodo) {
            '7d' => $corte->modify('-6 days'),
            '30d' => $corte->modify('-29 days'),
            default => $corte->modify('first day of this month')->modify('-11 months'),
        };
        $contexto = $base->enPeriodo($desde->format('Y-m-d'), $base->fechaCorte);
        $dias = $this->ventas->porDia($contexto);

        return [
            'periodo' => $consulta->periodo,
            'agrupacion' => $porMes ? 'mes' : 'dia',
            'desde' => $contexto->periodo->desde,
            'hasta' => $contexto->periodo->hasta,
            'puntos' => $porMes ? $this->sumarPorMes($dias) : $dias,
        ];
    }

    /**
     * @param  list<array{fecha: string, vendido: string, ventas_netas_comerciales: string}>  $dias
     * @return list<array{fecha: string, vendido: string, ventas_netas_comerciales: string}>
     */
    private function sumarPorMes(array $dias): array
    {
        $meses = [];
        foreach ($dias as $dia) {
            $mes = substr($dia['fecha'], 0, 7);
            $meses[$mes] = [
                'vendido' => ($meses[$mes]['vendido'] ?? Dinero::desde(0))->sumar(Dinero::desde($dia['vendido'])),
                'neto' => ($meses[$mes]['neto'] ?? Dinero::desde(0))->sumar(Dinero::desde($dia['ventas_netas_comerciales'])),
            ];
        }

        $puntos = [];
        foreach ($meses as $mes => $totales) {
            $puntos[] = [
                'fecha' => (string) $mes,
                'vendido' => $totales['vendido']->aCadena(),
                'ventas_netas_comerciales' => $totales['neto']->aCadena(),
            ];
        }

        return $puntos;
    }
}
