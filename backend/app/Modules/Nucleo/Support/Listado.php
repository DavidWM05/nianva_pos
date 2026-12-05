<?php

declare(strict_types=1);

namespace App\Modules\Nucleo\Support;

use App\Modules\Nucleo\Services\TenantContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

final class Listado
{
    /**
     * Declaracion:
     * [
     *     'campos_ordenables' => ['nombre', 'correo'],
     *     'orden_por_defecto' => 'nombre',
     *     'direccion_por_defecto' => 'asc',
     *     'filtros' => [
     *         'nombre' => 'like',
     *         'activo' => '=',
     *         'fecha' => ['operador' => 'rango_fechas'],
     *     ],
     *     'busqueda' => ['nombre', 'correo'],
     *     'filtros_por_defecto' => ['activo' => true],
     * ]
     *
     * Ejemplo con filtros relacionados, rangos y alcances:
     * [
     *     'filtros' => [
     *         'saldo_pendiente' => ['operador' => 'rango'],
     *         'cliente_id' => [
     *             'operador' => 'relacion',
     *             'tabla' => 'clientes',
     *             'columna_validacion' => 'ulid',
     *             'relacion' => 'cliente',
     *             'columna' => 'ulid',
     *         ],
     *     ],
     *     'busqueda' => ['folio', ['relacion' => 'cliente', 'columna' => 'nombre']],
     *     'alcances' => [
     *         'vencidas' => ['aplicar' => fn (Builder $q) => $q->whereDate('fecha_vencimiento', '<', today())],
     *         'con_saldo' => [
     *             'valor' => true,
     *             'aplicar' => fn (Builder $q) => $q->where('saldo_pendiente', '>', 0),
     *         ],
     *     ],
     * ]
     * Sin valor, el alcance requiere un parámetro verdadero. Con 'valor' => true
     * se aplica con cualquier parámetro no vacío, sin pasar ese valor al callback.
     *
     * @param  Builder<*>  $consulta
     * @param  array<string, mixed>  $declaracion
     * @param  array<string, mixed>  $permisos
     * @return array{
     *     items: array<int, mixed>,
     *     meta: array{total: int, page: int, rows: int, filtros_aplicados: object, permisos: array<string, mixed>}
     * }
     */
    public static function aplicar(Request $request, Builder $consulta, array $declaracion, array $permisos): array
    {
        $filtros = $declaracion['filtros'] ?? [];
        /** @var array<string, mixed> $aplicados */
        $aplicados = [];
        $porDefecto = $declaracion['filtros_por_defecto'] ?? [];

        foreach ($filtros as $campo => $configuracion) {
            foreach (self::parametrosDeFiltro($campo, $configuracion) as $parametro) {
                if ($request->query->has($parametro)) {
                    continue 2;
                }
            }

            if (array_key_exists($campo, $porDefecto)) {
                self::aplicarFiltro($consulta, $campo, $configuracion, $porDefecto[$campo], $aplicados);
            }
        }

        foreach ($filtros as $campo => $configuracion) {
            $parametros = self::parametrosDeFiltro($campo, $configuracion);
            $valores = [];

            foreach ($parametros as $parametro) {
                $valor = self::escalar($request, $parametro);

                if ($valor !== null) {
                    $valores[$parametro] = $valor;
                }
            }

            if ($valores === []) {
                continue;
            }

            self::aplicarFiltro($consulta, $campo, $configuracion, $valores, $aplicados);
        }

        foreach ($declaracion['alcances'] ?? [] as $nombre => $configuracion) {
            $parametro = $configuracion['parametro'] ?? "filtro_{$nombre}";
            $valor = self::escalar($request, $parametro);

            $aceptaValor = (bool) ($configuracion['valor'] ?? false);

            if (! $aceptaValor ? ! self::esVerdadero($valor) : $valor === null || $valor === '') {
                continue;
            }

            $aplicar = $configuracion['aplicar'] ?? null;

            if (is_callable($aplicar)) {
                $aplicar($consulta);
                $aplicados[$nombre] = true;
            }
        }

        $busqueda = trim(self::escalar($request, 'q') ?? '');

        if ($busqueda !== '' && ($columnas = $declaracion['busqueda'] ?? []) !== []) {
            $consulta->where(function (Builder $subconsulta) use ($columnas, $busqueda): void {
                foreach ($columnas as $columna) {
                    if (is_array($columna)) {
                        $relacion = (string) ($columna['relacion'] ?? '');
                        $campo = (string) ($columna['columna'] ?? '');
                        if ($relacion !== '' && $campo !== '') {
                            $subconsulta->orWhereHas($relacion, fn (Builder $relacionConsulta) => $relacionConsulta->where($campo, 'like', "%{$busqueda}%"));
                        }

                        continue;
                    }

                    $subconsulta->orWhere($columna, 'like', "%{$busqueda}%");
                }
            });
            $aplicados['q'] = $busqueda;
        }

        $camposOrdenables = $declaracion['campos_ordenables'] ?? [];
        $campoOrden = self::escalar($request, 'sort_field') ?? '';
        $campoValido = in_array($campoOrden, $camposOrdenables, true);

        if (! $campoValido) {
            $campoOrden = (string) ($declaracion['orden_por_defecto'] ?? $camposOrdenables[0] ?? 'id');
        }

        $direccionSolicitada = self::escalar($request, 'sort_order');
        $orden = $campoValido && in_array($direccionSolicitada, ['asc', 'desc'], true)
            ? $direccionSolicitada
            : (($declaracion['direccion_por_defecto'] ?? 'asc') === 'desc' ? 'desc' : 'asc');
        $consulta->orderBy($campoOrden, $orden);

        $rows = max(1, min(100, (int) (self::escalar($request, 'rows') ?? 25)));
        $page = max(1, (int) (self::escalar($request, 'page') ?? 1));
        $paginador = $consulta->paginate($rows, ['*'], 'page', $page);

        return [
            'items' => $paginador->items(),
            'meta' => [
                'total' => $paginador->total(),
                'page' => $paginador->currentPage(),
                'rows' => $rows,
                'filtros_aplicados' => new \ArrayObject($aplicados),
                'permisos' => $permisos,
            ],
        ];
    }

    /**
     * Valor de un parametro de query solo si es texto o numero: uno que llega como
     * arreglo (`?q[]=x`) se trata como ausente, en vez de reventar con un 500.
     */
    private static function escalar(Request $request, string $parametro): ?string
    {
        $valor = $request->query->all()[$parametro] ?? null;

        return is_string($valor) || is_int($valor) || is_float($valor) ? (string) $valor : null;
    }

    /**
     * @param  string|array<string, mixed>  $configuracion
     * @return list<string>
     */
    private static function parametrosDeFiltro(string $campo, string|array $configuracion): array
    {
        $operador = is_array($configuracion) ? ($configuracion['operador'] ?? '=') : $configuracion;

        if ($operador === 'rango_fechas') {
            return [
                $configuracion['desde'] ?? "filtro_{$campo}_desde",
                $configuracion['hasta'] ?? "filtro_{$campo}_hasta",
            ];
        }

        if ($operador === 'rango') {
            return [
                $configuracion['min'] ?? "filtro_{$campo}_min",
                $configuracion['max'] ?? "filtro_{$campo}_max",
            ];
        }

        return ["filtro_{$campo}"];
    }

    /**
     * @param  Builder<*>  $consulta
     * @param  string|array<string, mixed>  $configuracion
     * @param  array<string, mixed>  $aplicados
     */
    private static function aplicarFiltro(Builder $consulta, string $campo, string|array $configuracion, mixed $valores, array &$aplicados): void
    {
        $operador = is_array($configuracion) ? ($configuracion['operador'] ?? '=') : $configuracion;

        if ($operador === 'rango_fechas') {
            $parametroDesde = is_array($configuracion) ? ($configuracion['desde'] ?? "filtro_{$campo}_desde") : "filtro_{$campo}_desde";
            $parametroHasta = is_array($configuracion) ? ($configuracion['hasta'] ?? "filtro_{$campo}_hasta") : "filtro_{$campo}_hasta";
            $desde = is_array($valores) ? ($valores['desde'] ?? $valores[$parametroDesde] ?? '') : '';
            $hasta = is_array($valores) ? ($valores['hasta'] ?? $valores[$parametroHasta] ?? '') : '';

            if ($desde !== '') {
                $consulta->whereDate($campo, '>=', $desde);
                $aplicados["{$campo}_desde"] = $desde;
            }

            if ($hasta !== '') {
                $consulta->whereDate($campo, '<=', $hasta);
                $aplicados["{$campo}_hasta"] = $hasta;
            }

            return;
        }

        if ($operador === 'rango') {
            $parametroMin = is_array($configuracion) ? ($configuracion['min'] ?? "filtro_{$campo}_min") : "filtro_{$campo}_min";
            $parametroMax = is_array($configuracion) ? ($configuracion['max'] ?? "filtro_{$campo}_max") : "filtro_{$campo}_max";
            $minimo = is_array($valores) ? ($valores[$parametroMin] ?? '') : '';
            $maximo = is_array($valores) ? ($valores[$parametroMax] ?? '') : '';

            if ($minimo !== '') {
                $consulta->where($campo, '>=', $minimo);
                $aplicados["{$campo}_min"] = $minimo;
            }

            if ($maximo !== '') {
                $consulta->where($campo, '<=', $maximo);
                $aplicados["{$campo}_max"] = $maximo;
            }

            return;
        }

        $valor = is_array($valores) ? ($valores["filtro_{$campo}"] ?? null) : $valores;

        if ($valor === null || $valor === '') {
            return;
        }

        if ($operador === 'relacion') {
            $tabla = (string) ($configuracion['tabla'] ?? '');
            $tenantId = app(TenantContext::class)->id();

            if ($tabla === '' || $tenantId === null) {
                return;
            }

            $columnaValidacion = (string) ($configuracion['columna_validacion'] ?? 'id');

            if ($columnaValidacion === 'ulid') {
                $valor = strtolower($valor);
            }

            $regla = $columnaValidacion === 'ulid'
                ? ReglasTenant::existeUlid($tabla, $tenantId)
                : ReglasTenant::existe($tabla, $tenantId);

            $existe = Validator::make(
                ['valor' => $valor],
                ['valor' => $regla],
            )->passes();

            if (! $existe) {
                $consulta->whereRaw('1 = 0');

                return;
            }

            $relacion = (string) ($configuracion['relacion'] ?? '');
            $columna = (string) ($configuracion['columna'] ?? $campo);

            if ($relacion !== '') {
                $consulta->whereHas(
                    $relacion,
                    fn (Builder $relacionConsulta) => $relacionConsulta->where($columna, $valor),
                );
            } else {
                $consulta->where($campo, $valor);
            }

            $aplicados[$campo] = $valor;

            return;
        }

        if ($operador === 'like') {
            $columnas = is_array($configuracion) ? ($configuracion['columnas'] ?? [$campo]) : [$campo];
            $relaciones = is_array($configuracion) ? ($configuracion['relaciones'] ?? []) : [];

            $consulta->where(function (Builder $subconsulta) use ($columnas, $relaciones, $valor): void {
                foreach ($columnas as $columna) {
                    $subconsulta->orWhere($columna, 'like', "%{$valor}%");
                }

                foreach ($relaciones as $relacion) {
                    $nombre = (string) ($relacion['relacion'] ?? '');
                    $columna = (string) ($relacion['columna'] ?? '');
                    if ($nombre !== '' && $columna !== '') {
                        $subconsulta->orWhereHas($nombre, fn (Builder $relacionConsulta) => $relacionConsulta->where($columna, 'like', "%{$valor}%"));
                    }
                }
            });
        } else {
            $consulta->where($campo, $valor);
        }

        $aplicados[$campo] = $valor;
    }

    private static function esVerdadero(?string $valor): bool
    {
        return $valor !== null && in_array(strtolower($valor), ['1', 'true', 'on', 'si', 'sí'], true);
    }
}
